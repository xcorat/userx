/**
 * Browser client service for the opt-in non-custodial federated account provider
 * (`araliya-net-accounts`: OPAQUE RFC 9807 + Passkeys with WebAuthn PRF).
 *
 * Security invariants:
 * - Never sends passwords, PINs, WebAuthn PRF outputs, `mvk`, or `ik_sk` to the relay.
 * - `scrubWebAuthnCredentialJson` extracts `prf.results.first` into a local `Uint8Array`
 *   and omits `prf` / `prf.results` from the JSON transmitted to `/accounts/passkey/*\/finish`.
 * - Raw PRF and MVK byte buffers are zeroed via `.fill(0)` in `finally` blocks.
 */

import { browser } from '$app/environment';
import { pubkeyToHex } from '$lib/services/araliya.service';
import { loadDeviceWrappedMvk, saveDeviceWrappedMvk } from '$lib/services/vault.storage';

type WasmModule = typeof import('$wasm/araliya_net_wasm');

export interface MasterVaultDto {
	vault_id: string;
	account_id: string;
	user_pubkey: string;
	vault_version: number;
	aead_alg: 'xchacha20poly1305' | 'aes256gcm';
	mvk_key_id_b64: string;
	encrypted_ik_sk_b64: string;
	pop_signature_b64: string;
}

export interface KeyslotEnvelopeDto {
	slot_id: string;
	vault_id: string;
	account_id: string;
	slot_type: 'passkey_prf' | 'opaque_password' | 'opaque_pin';
	passkey_cred_id_b64?: string;
	kdf_info: string;
	slot_salt_b64: string;
	prf_eval_salt_b64?: string;
	wrapped_mvk_b64: string;
}

export interface UnlockedAccountResult {
	accountId: string;
	userPubkeyHex: string;
	sessionToken: string;
	sessionScope: 'full' | 'pending_vault_unlock';
	secretKey?: string;
	publicKey?: string;
	x25519Pubkey?: string;
	needsPinSetup?: boolean;
	needsPinUnlock?: boolean;
	vault?: MasterVaultDto | null;
	keyslots?: KeyslotEnvelopeDto[];
}

export interface ScrubbedWebAuthnCredential {
	payload: Record<string, unknown>;
	prfEnabled: boolean;
	prfFirst: Uint8Array | null;
}

interface PrfExtensionResult {
	enabled?: boolean;
	results?: {
		first?: BufferSource;
	};
}

let wasmModPromise: Promise<WasmModule> | null = null;

async function ensureWasm(): Promise<WasmModule> {
	if (!browser) {
		throw new Error('Accounts service is only available in the browser');
	}
	if (!wasmModPromise) {
		wasmModPromise = (async () => {
			const [mod, wasmUrlMod] = await Promise.all([
				import('$wasm/araliya_net_wasm.js'),
				import('$wasm/araliya_net_wasm_bg.wasm?url')
			]);
			await mod.default({ module_or_path: wasmUrlMod.default });
			return mod;
		})().catch((err) => {
			wasmModPromise = null;
			throw err;
		});
	}
	return wasmModPromise;
}

function bytesToBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (let i = 0; i < bytes.length; i += 1) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64u: string): Uint8Array<ArrayBuffer> {
	const normalized = b64u.trim().replace(/-/g, '+').replace(/_/g, '/');
	const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
	const binary = atob(padded);
	const out = new Uint8Array(new ArrayBuffer(binary.length));
	for (let i = 0; i < binary.length; i += 1) {
		out[i] = binary.charCodeAt(i);
	}
	return out;
}

function bufferSourceToCopy(src: BufferSource): Uint8Array {
	const view =
		src instanceof ArrayBuffer
			? new Uint8Array(src)
			: new Uint8Array(src.buffer, src.byteOffset, src.byteLength);
	const copy = new Uint8Array(view.byteLength);
	copy.set(view);
	return copy;
}

function trimBaseUrl(baseUrl: string): string {
	return baseUrl.replace(/\/+$/, '');
}

async function postJson<T>(
	baseUrl: string,
	path: string,
	body: unknown,
	sessionToken?: string
): Promise<T> {
	const headers: Record<string, string> = { 'Content-Type': 'application/json' };
	if (sessionToken) {
		headers.Authorization = `Bearer ${sessionToken}`;
	}
	const res = await fetch(`${trimBaseUrl(baseUrl)}${path}`, {
		method: 'POST',
		headers,
		body: JSON.stringify(body)
	});
	const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
	if (!res.ok) {
		const msg = typeof data.message === 'string' ? data.message : `HTTP ${res.status}`;
		const err = new Error(msg) as Error & { status?: number; code?: string };
		err.status = res.status;
		if (typeof data.error === 'string') err.code = data.error;
		throw err;
	}
	return data as T;
}

/**
 * Extract WebAuthn PRF output into a disposable local `Uint8Array` and build a
 * sanitized credential JSON payload with NO `prf` or `prf.results` fields.
 * Callers MUST call `prfFirst?.fill(0)` in a `finally` block.
 */
export function scrubWebAuthnCredentialJson(
	cred: PublicKeyCredential
): ScrubbedWebAuthnCredential {
	const extResults = cred.getClientExtensionResults() as { prf?: PrfExtensionResult };
	const prf = extResults?.prf;
	const prfEnabled = Boolean(prf?.enabled || prf?.results?.first);
	const prfFirst = prf?.results?.first ? bufferSourceToCopy(prf.results.first) : null;

	const rawIdB64 = bytesToBase64Url(new Uint8Array(cred.rawId));
	const response = cred.response;

	if ('attestationObject' in response) {
		const att = response as AuthenticatorAttestationResponse;
		const transports =
			typeof att.getTransports === 'function' ? att.getTransports() : undefined;
		return {
			payload: {
				id: cred.id,
				rawId: rawIdB64,
				type: 'public-key',
				response: {
					attestationObject: bytesToBase64Url(new Uint8Array(att.attestationObject)),
					clientDataJSON: bytesToBase64Url(new Uint8Array(att.clientDataJSON)),
					...(transports ? { transports } : {})
				},
				extensions: {}
			},
			prfEnabled,
			prfFirst
		};
	}

	const assertion = response as AuthenticatorAssertionResponse;
	return {
		payload: {
			id: cred.id,
			rawId: rawIdB64,
			type: 'public-key',
			response: {
				authenticatorData: bytesToBase64Url(new Uint8Array(assertion.authenticatorData)),
				clientDataJSON: bytesToBase64Url(new Uint8Array(assertion.clientDataJSON)),
				signature: bytesToBase64Url(new Uint8Array(assertion.signature)),
				...(assertion.userHandle
					? { userHandle: bytesToBase64Url(new Uint8Array(assertion.userHandle)) }
					: {})
			},
			extensions: {}
		},
		prfEnabled,
		prfFirst
	};
}

function decodeCreationOptions(
	optionsJson: Record<string, unknown>,
	prfSalt: Uint8Array<ArrayBuffer>
): PublicKeyCredentialCreationOptions {
	const pk = (optionsJson.publicKey ?? optionsJson) as Record<string, unknown>;
	const user = pk.user as Record<string, unknown>;
	const excludeRaw = Array.isArray(pk.excludeCredentials) ? pk.excludeCredentials : [];
	return {
		...pk,
		challenge: base64UrlToBytes(String(pk.challenge)),
		user: {
			...user,
			id: base64UrlToBytes(String(user.id))
		},
		excludeCredentials: excludeRaw.map((item) => {
			const c = item as Record<string, unknown>;
			return {
				...c,
				type: 'public-key' as const,
				id: base64UrlToBytes(String(c.id))
			};
		}),
		extensions: {
			...(pk.extensions as AuthenticationExtensionsClientInputs | undefined),
			prf: { eval: { first: prfSalt } }
		}
	} as unknown as PublicKeyCredentialCreationOptions;
}

function decodeRequestOptions(
	optionsJson: Record<string, unknown>,
	prfSalt: Uint8Array<ArrayBuffer>
): PublicKeyCredentialRequestOptions {
	const pk = (optionsJson.publicKey ?? optionsJson) as Record<string, unknown>;
	const allowRaw = Array.isArray(pk.allowCredentials) ? pk.allowCredentials : [];
	return {
		...pk,
		challenge: base64UrlToBytes(String(pk.challenge)),
		allowCredentials: allowRaw.map((item) => {
			const c = item as Record<string, unknown>;
			return {
				...c,
				type: 'public-key' as const,
				id: base64UrlToBytes(String(c.id))
			};
		}),
		extensions: {
			...(pk.extensions as AuthenticationExtensionsClientInputs | undefined),
			prf: { eval: { first: prfSalt } }
		}
	} as unknown as PublicKeyCredentialRequestOptions;
}

/** Register a new account with an RFC 9807 OPAQUE password and non-custodial `MasterVaultV2`. */
export async function registerWithOpaquePassword(
	baseUrl: string,
	username: string,
	password: string,
	opts?: { displayName?: string; secretKeyB64?: string; deviceLabel?: string }
): Promise<UnlockedAccountResult> {
	const wasm = await ensureWasm();
	const kp = opts?.secretKeyB64
		? {
				secretKey: opts.secretKeyB64,
				publicKey: wasm.derivePublicKey(opts.secretKeyB64),
				x25519Pubkey: ''
			}
		: (wasm.generateKeypair() as { secretKey: string; publicKey: string; x25519Pubkey: string });
	const userPubkeyHex = pubkeyToHex(kp.publicKey);

	const regStart = wasm.opaqueRegisterStart(password) as {
		stateJson: string;
		requestB64: string;
	};
	const startResp = await postJson<{
		ceremony_id: string;
		account_id: string;
		vault_id: string;
		slot_id: string;
		registration_response_b64: string;
		pop_nonce_b64: string;
		timestamp_ms: number;
	}>(baseUrl, '/accounts/opaque/register/start', {
		username,
		user_pubkey: userPubkeyHex,
		registration_request_b64: regStart.requestB64,
		display_name: opts?.displayName
	});

	const regFin = wasm.opaqueRegisterFinish(
		regStart.stateJson,
		password,
		startResp.registration_response_b64
	) as { registrationUploadB64: string; exportKeyB64: string };

	const popSig = wasm.signAccountPop(
		kp.secretKey,
		'register_opaque',
		startResp.ceremony_id,
		startResp.pop_nonce_b64,
		startResp.timestamp_ms
	);
	const created = wasm.createMasterVaultWithOpaque(
		startResp.account_id,
		startResp.vault_id,
		startResp.slot_id,
		'opaque_password',
		kp.secretKey,
		regFin.exportKeyB64,
		popSig
	) as { vault: MasterVaultDto; keyslot: KeyslotEnvelopeDto; mvkB64: string };

	const finResp = await postJson<{
		account_id: string;
		user_pubkey: string;
		session_token: string;
		session_scope: 'full' | 'pending_vault_unlock';
	}>(baseUrl, '/accounts/opaque/register/finish', {
		ceremony_id: startResp.ceremony_id,
		registration_upload_b64: regFin.registrationUploadB64,
		vault: created.vault,
		keyslot: created.keyslot,
		pop_signature_b64: popSig,
		device_label: opts?.deviceLabel
	});

	return {
		accountId: finResp.account_id,
		userPubkeyHex: finResp.user_pubkey,
		sessionToken: finResp.session_token,
		sessionScope: finResp.session_scope,
		secretKey: kp.secretKey,
		publicKey: kp.publicKey,
		x25519Pubkey: kp.x25519Pubkey
	};
}

/** Log in with an RFC 9807 OPAQUE password and decrypt `MasterVaultV2` locally. */
export async function loginWithOpaquePassword(
	baseUrl: string,
	username: string,
	password: string,
	deviceLabel?: string
): Promise<UnlockedAccountResult> {
	const wasm = await ensureWasm();
	const loginStart = wasm.opaqueLoginStart(password) as {
		stateJson: string;
		requestB64: string;
	};
	const startResp = await postJson<{
		ceremony_id: string;
		credential_response_b64: string;
	}>(baseUrl, '/accounts/opaque/login/start', {
		username,
		credential_request_b64: loginStart.requestB64
	});
	const loginFin = wasm.opaqueLoginFinish(
		loginStart.stateJson,
		password,
		startResp.credential_response_b64
	) as { credentialFinalizationB64: string; exportKeyB64: string };
	const finResp = await postJson<{
		account_id: string;
		user_pubkey: string;
		session_token: string;
		session_scope: 'full' | 'pending_vault_unlock';
		vault?: MasterVaultDto;
		keyslots?: KeyslotEnvelopeDto[];
	}>(baseUrl, '/accounts/opaque/login/finish', {
		ceremony_id: startResp.ceremony_id,
		credential_finalization_b64: loginFin.credentialFinalizationB64,
		device_label: deviceLabel
	});

	const pwSlot = finResp.keyslots?.find((k) => k.slot_type === 'opaque_password');
	if (!finResp.vault || !pwSlot) {
		throw new Error('Relay did not return an opaque_password keyslot');
	}
	const unlocked = wasm.unwrapMasterVaultWithOpaque(
		JSON.stringify(finResp.vault),
		JSON.stringify(pwSlot),
		loginFin.exportKeyB64
	) as { secretKey: string; publicKey: string; x25519Pubkey: string; mvkB64: string };

	return {
		accountId: finResp.account_id,
		userPubkeyHex: finResp.user_pubkey,
		sessionToken: finResp.session_token,
		sessionScope: finResp.session_scope,
		secretKey: unlocked.secretKey,
		publicKey: unlocked.publicKey,
		x25519Pubkey: unlocked.x25519Pubkey
	};
}

/**
 * Register a new account (or enroll an additional passkey) using WebAuthn Passkeys + PRF.
 *
 * Implements the 2-step `create()` -> `get()` PRF fallback when an authenticator reports
 * `prf.enabled: true` without evaluating `prf.results.first` during creation.
 * On non-PRF browsers/authenticators, returns `needsPinSetup: true` with a
 * `pending_vault_unlock` session token so the caller invokes `setupOpaquePin`.
 */
export async function registerWithPasskey(
	baseUrl: string,
	opts: {
		username?: string;
		displayName?: string;
		label?: string;
		secretKeyB64?: string;
		existingSessionToken?: string;
		mvkB64?: string;
		deviceLabel?: string;
	}
): Promise<UnlockedAccountResult> {
	if (!browser || !navigator.credentials?.create) {
		throw new Error('WebAuthn Passkeys are not supported in this browser');
	}
	const wasm = await ensureWasm();
	const kp = opts.secretKeyB64
		? {
				secretKey: opts.secretKeyB64,
				publicKey: wasm.derivePublicKey(opts.secretKeyB64),
				x25519Pubkey: ''
			}
		: (wasm.generateKeypair() as { secretKey: string; publicKey: string; x25519Pubkey: string });
	const userPubkeyHex = pubkeyToHex(kp.publicKey);

	const startResp = await postJson<{
		ceremony_id: string;
		account_id: string;
		vault_id: string;
		slot_id: string;
		pop_nonce_b64?: string;
		timestamp_ms: number;
		prf_eval_salt_b64: string;
		creation_options: Record<string, unknown>;
		is_new_account: boolean;
	}>(
		baseUrl,
		'/accounts/passkey/register/start',
		{
			username: opts.username,
			display_name: opts.displayName,
			label: opts.label,
			user_pubkey: opts.existingSessionToken ? undefined : userPubkeyHex
		},
		opts.existingSessionToken
	);

	const prfSalt = base64UrlToBytes(startResp.prf_eval_salt_b64);
	const cred = (await navigator.credentials.create({
		publicKey: decodeCreationOptions(startResp.creation_options, prfSalt)
	})) as PublicKeyCredential | null;
	if (!cred) {
		throw new Error('Passkey creation was cancelled');
	}

	const scrubbed = scrubWebAuthnCredentialJson(cred);
	let prfBytes = scrubbed.prfFirst;
	let prfSupported = scrubbed.prfEnabled;

	try {
		// 2-step PRF fallback: if authenticator enabled PRF on create() without returning results.first,
		// run one immediate assertion to derive the 32-byte PRF output before finishing registration.
		if (prfSupported && !prfBytes) {
			const challenge = new Uint8Array(new ArrayBuffer(32));
			crypto.getRandomValues(challenge);
			const followUp = (await navigator.credentials.get({
				publicKey: {
					challenge,
					allowCredentials: [{ id: cred.rawId, type: 'public-key' }],
					userVerification: 'required',
					extensions: { prf: { eval: { first: prfSalt } } }
				} as PublicKeyCredentialRequestOptions
			})) as PublicKeyCredential | null;
			if (followUp) {
				const followScrub = scrubWebAuthnCredentialJson(followUp);
				prfBytes = followScrub.prfFirst;
			}
			if (!prfBytes) {
				prfSupported = false;
			}
		}

		const credIdB64 = bytesToBase64Url(new Uint8Array(cred.rawId));
		let popSig: string | undefined;
		if (startResp.is_new_account) {
			if (!startResp.pop_nonce_b64) {
				throw new Error('Missing PoP nonce from passkey registration start');
			}
			popSig = wasm.signAccountPop(
				kp.secretKey,
				'register_passkey',
				startResp.ceremony_id,
				startResp.pop_nonce_b64,
				startResp.timestamp_ms
			);
		}

		let vault: MasterVaultDto | undefined;
		let keyslot: KeyslotEnvelopeDto | undefined;
		let mvkBytesForCache: Uint8Array | null = null;

		if (prfSupported && prfBytes) {
			if (startResp.is_new_account && popSig) {
				const created = wasm.createMasterVaultWithPrf(
					startResp.account_id,
					startResp.vault_id,
					startResp.slot_id,
					credIdB64,
					startResp.prf_eval_salt_b64,
					kp.secretKey,
					prfBytes,
					popSig
				) as { vault: MasterVaultDto; keyslot: KeyslotEnvelopeDto; mvkB64: string };
				vault = created.vault;
				keyslot = created.keyslot;
				mvkBytesForCache = base64UrlToBytes(created.mvkB64);
			} else if (opts.mvkB64) {
				keyslot = wasm.wrapMvkKeyslotWithPrf(
					startResp.account_id,
					userPubkeyHex,
					startResp.vault_id,
					startResp.slot_id,
					credIdB64,
					startResp.prf_eval_salt_b64,
					opts.mvkB64,
					prfBytes
				) as KeyslotEnvelopeDto;
			}
		}

		const finResp = await postJson<{
			account_id: string;
			user_pubkey: string;
			credential_id_b64: string;
			prf_supported: boolean;
			session_token?: string;
			session_scope?: 'full' | 'pending_vault_unlock';
		}>(
			baseUrl,
			'/accounts/passkey/register/finish',
			{
				ceremony_id: startResp.ceremony_id,
				credential: scrubbed.payload,
				prf_supported: prfSupported && Boolean(prfBytes),
				label: opts.label,
				vault,
				keyslot,
				pop_signature_b64: popSig,
				device_label: opts.deviceLabel
			},
			opts.existingSessionToken
		);

		if (mvkBytesForCache) {
			try {
				await saveDeviceWrappedMvk(finResp.account_id, mvkBytesForCache);
			} finally {
				mvkBytesForCache.fill(0);
			}
		}

		const isPending = finResp.session_scope === 'pending_vault_unlock';
		return {
			accountId: finResp.account_id,
			userPubkeyHex: finResp.user_pubkey,
			sessionToken: finResp.session_token ?? opts.existingSessionToken ?? '',
			sessionScope: finResp.session_scope ?? 'full',
			secretKey: kp.secretKey,
			publicKey: kp.publicKey,
			x25519Pubkey: kp.x25519Pubkey,
			needsPinSetup: isPending
		};
	} finally {
		prfBytes?.fill(0);
	}
}

/**
 * 1-tap discoverable (`username` omitted) or username-scoped Passkey login.
 *
 * - If PRF is available and matches a `passkey_prf` keyslot, unlocks `ik_sk` immediately.
 * - If PRF is unavailable, checks the browser's non-extractable IndexedDB `mvk` cache
 *   before falling back to `needsPinUnlock: true`.
 */
export async function loginWithPasskey(
	baseUrl: string,
	username?: string,
	deviceLabel?: string
): Promise<UnlockedAccountResult> {
	if (!browser || !navigator.credentials?.get) {
		throw new Error('WebAuthn Passkeys are not supported in this browser');
	}
	const wasm = await ensureWasm();
	const startResp = await postJson<{
		ceremony_id: string;
		prf_eval_salt_b64: string;
		request_options: Record<string, unknown>;
	}>(baseUrl, '/accounts/passkey/login/start', { username });

	const prfSalt = base64UrlToBytes(startResp.prf_eval_salt_b64);
	const cred = (await navigator.credentials.get({
		publicKey: decodeRequestOptions(startResp.request_options, prfSalt)
	})) as PublicKeyCredential | null;
	if (!cred) {
		throw new Error('Passkey sign-in was cancelled');
	}

	const scrubbed = scrubWebAuthnCredentialJson(cred);
	const prfBytes = scrubbed.prfFirst;
	try {
		const finResp = await postJson<{
			account_id: string;
			user_pubkey: string;
			session_token: string;
			session_scope: 'full' | 'pending_vault_unlock';
			vault?: MasterVaultDto;
			keyslots?: KeyslotEnvelopeDto[];
		}>(baseUrl, '/accounts/passkey/login/finish', {
			ceremony_id: startResp.ceremony_id,
			credential: scrubbed.payload,
			device_label: deviceLabel
		});

		const credIdB64 = bytesToBase64Url(new Uint8Array(cred.rawId));
		const prfSlot = finResp.keyslots?.find(
			(k) => k.slot_type === 'passkey_prf' && k.passkey_cred_id_b64 === credIdB64
		);

		if (finResp.vault && prfSlot && prfBytes) {
			const unlocked = wasm.unwrapMasterVaultWithPrf(
				JSON.stringify(finResp.vault),
				JSON.stringify(prfSlot),
				prfBytes
			) as { secretKey: string; publicKey: string; x25519Pubkey: string; mvkB64: string };
			const mvkCopy = base64UrlToBytes(unlocked.mvkB64);
			try {
				await saveDeviceWrappedMvk(finResp.account_id, mvkCopy);
			} finally {
				mvkCopy.fill(0);
			}
			return {
				accountId: finResp.account_id,
				userPubkeyHex: finResp.user_pubkey,
				sessionToken: finResp.session_token,
				sessionScope: finResp.session_scope,
				secretKey: unlocked.secretKey,
				publicKey: unlocked.publicKey,
				x25519Pubkey: unlocked.x25519Pubkey
			};
		}

		// Non-PRF fallback: attempt 1-tap local unlock from IndexedDB non-extractable CryptoKey cache.
		if (finResp.vault) {
			const cachedMvk = await loadDeviceWrappedMvk(finResp.account_id);
			if (cachedMvk) {
				try {
					const unlocked = wasm.unlockMasterVaultWithMvk(
						JSON.stringify(finResp.vault),
						cachedMvk
					) as { secretKey: string; publicKey: string; x25519Pubkey: string };
					return {
						accountId: finResp.account_id,
						userPubkeyHex: finResp.user_pubkey,
						sessionToken: finResp.session_token,
						sessionScope: finResp.session_scope,
						secretKey: unlocked.secretKey,
						publicKey: unlocked.publicKey,
						x25519Pubkey: unlocked.x25519Pubkey
					};
				} finally {
					cachedMvk.fill(0);
				}
			}
		}

		return {
			accountId: finResp.account_id,
			userPubkeyHex: finResp.user_pubkey,
			sessionToken: finResp.session_token,
			sessionScope: finResp.session_scope,
			needsPinUnlock: true,
			vault: finResp.vault ?? null,
			keyslots: finResp.keyslots ?? []
		};
	} finally {
		prfBytes?.fill(0);
	}
}

/** Configure a mandatory OPAQUE-hardened Vault PIN (5-attempt permanent lockout). */
export async function setupOpaquePin(
	baseUrl: string,
	sessionToken: string,
	accountId: string,
	userPubkeyHex: string,
	secretKeyB64: string,
	pin: string,
	opts?: { mvkB64?: string }
): Promise<UnlockedAccountResult> {
	const wasm = await ensureWasm();
	const regStart = wasm.opaqueRegisterStart(pin) as { stateJson: string; requestB64: string };
	const startResp = await postJson<{
		ceremony_id: string;
		account_id: string;
		vault_id: string;
		slot_id: string;
		registration_response_b64: string;
		pop_nonce_b64: string;
		timestamp_ms: number;
	}>(
		baseUrl,
		'/accounts/pin/setup/start',
		{ registration_request_b64: regStart.requestB64 },
		sessionToken
	);
	const regFin = wasm.opaqueRegisterFinish(
		regStart.stateJson,
		pin,
		startResp.registration_response_b64
	) as { registrationUploadB64: string; exportKeyB64: string };
	const popSig = wasm.signAccountPop(
		secretKeyB64,
		'setup_pin',
		startResp.ceremony_id,
		startResp.pop_nonce_b64,
		startResp.timestamp_ms
	);

	let vault: MasterVaultDto | undefined;
	let keyslot: KeyslotEnvelopeDto;
	let mvkBytesForCache: Uint8Array;

	if (opts?.mvkB64) {
		keyslot = wasm.wrapMvkKeyslotWithOpaque(
			accountId,
			userPubkeyHex,
			startResp.vault_id,
			startResp.slot_id,
			'opaque_pin',
			opts.mvkB64,
			regFin.exportKeyB64
		) as KeyslotEnvelopeDto;
		mvkBytesForCache = base64UrlToBytes(opts.mvkB64);
	} else {
		const created = wasm.createMasterVaultWithOpaque(
			startResp.account_id,
			startResp.vault_id,
			startResp.slot_id,
			'opaque_pin',
			secretKeyB64,
			regFin.exportKeyB64,
			popSig
		) as { vault: MasterVaultDto; keyslot: KeyslotEnvelopeDto; mvkB64: string };
		vault = created.vault;
		keyslot = created.keyslot;
		mvkBytesForCache = base64UrlToBytes(created.mvkB64);
	}

	const finResp = await postJson<{
		account_id: string;
		user_pubkey: string;
		session_token: string;
		session_scope: 'full' | 'pending_vault_unlock';
	}>(
		baseUrl,
		'/accounts/pin/setup/finish',
		{
			ceremony_id: startResp.ceremony_id,
			registration_upload_b64: regFin.registrationUploadB64,
			vault,
			keyslot,
			pop_signature_b64: popSig
		},
		sessionToken
	);

	try {
		await saveDeviceWrappedMvk(finResp.account_id, mvkBytesForCache);
	} finally {
		mvkBytesForCache.fill(0);
	}

	return {
		accountId: finResp.account_id,
		userPubkeyHex: finResp.user_pubkey,
		sessionToken: finResp.session_token || sessionToken,
		sessionScope: finResp.session_scope,
		secretKey: secretKeyB64
	};
}

/** Unlock a `pending_vault_unlock` session using the user's OPAQUE-hardened Vault PIN. */
export async function unlockWithOpaquePin(
	baseUrl: string,
	sessionToken: string,
	pin: string
): Promise<UnlockedAccountResult> {
	const wasm = await ensureWasm();
	const loginStart = wasm.opaqueLoginStart(pin) as { stateJson: string; requestB64: string };
	const startResp = await postJson<{
		ceremony_id: string;
		credential_response_b64: string;
		attempts_remaining: number;
	}>(
		baseUrl,
		'/accounts/pin/unlock/start',
		{ credential_request_b64: loginStart.requestB64 },
		sessionToken
	);
	const loginFin = wasm.opaqueLoginFinish(
		loginStart.stateJson,
		pin,
		startResp.credential_response_b64
	) as { credentialFinalizationB64: string; exportKeyB64: string };
	const finResp = await postJson<{
		account_id: string;
		user_pubkey: string;
		session_scope: 'full' | 'pending_vault_unlock';
		vault?: MasterVaultDto;
		keyslots?: KeyslotEnvelopeDto[];
	}>(
		baseUrl,
		'/accounts/pin/unlock/finish',
		{
			ceremony_id: startResp.ceremony_id,
			credential_finalization_b64: loginFin.credentialFinalizationB64
		},
		sessionToken
	);

	const pinSlot = finResp.keyslots?.find((k) => k.slot_type === 'opaque_pin');
	if (!finResp.vault || !pinSlot) {
		throw new Error('Relay did not return an opaque_pin keyslot');
	}
	const unlocked = wasm.unwrapMasterVaultWithOpaque(
		JSON.stringify(finResp.vault),
		JSON.stringify(pinSlot),
		loginFin.exportKeyB64
	) as { secretKey: string; publicKey: string; x25519Pubkey: string; mvkB64: string };

	const mvkCopy = base64UrlToBytes(unlocked.mvkB64);
	try {
		await saveDeviceWrappedMvk(finResp.account_id, mvkCopy);
	} finally {
		mvkCopy.fill(0);
	}

	return {
		accountId: finResp.account_id,
		userPubkeyHex: finResp.user_pubkey,
		sessionToken,
		sessionScope: finResp.session_scope,
		secretKey: unlocked.secretKey,
		publicKey: unlocked.publicKey,
		x25519Pubkey: unlocked.x25519Pubkey
	};
}

/** Recover an account using an offline `araliya-recovery:v1:` token and set a new OPAQUE password. */
export async function recoverAccountWithToken(
	baseUrl: string,
	recoveryToken: string,
	newPassword: string,
	deviceLabel?: string
): Promise<UnlockedAccountResult> {
	const wasm = await ensureWasm();
	const recovered = wasm.importRecoveryKey(recoveryToken) as {
		secretKey: string;
		publicKey: string;
		x25519Pubkey: string;
	};
	const userPubkeyHex = pubkeyToHex(recovered.publicKey);
	const regStart = wasm.opaqueRegisterStart(newPassword) as {
		stateJson: string;
		requestB64: string;
	};

	const chal = await postJson<{
		ceremony_id: string;
		account_id: string;
		vault_id: string;
		slot_id: string;
		user_pubkey: string;
		pop_nonce_b64: string;
		timestamp_ms: number;
		opaque_registration_response_b64?: string;
	}>(baseUrl, '/accounts/recover/challenge', {
		user_pubkey: userPubkeyHex,
		opaque_registration_request_b64: regStart.requestB64
	});
	if (!chal.opaque_registration_response_b64) {
		throw new Error('Relay did not return OPAQUE recovery challenge response');
	}

	const regFin = wasm.opaqueRegisterFinish(
		regStart.stateJson,
		newPassword,
		chal.opaque_registration_response_b64
	) as { registrationUploadB64: string; exportKeyB64: string };
	const popSig = wasm.signAccountPop(
		recovered.secretKey,
		'recover_vault',
		chal.ceremony_id,
		chal.pop_nonce_b64,
		chal.timestamp_ms
	);
	const created = wasm.createMasterVaultWithOpaque(
		chal.account_id,
		chal.vault_id,
		chal.slot_id,
		'opaque_password',
		recovered.secretKey,
		regFin.exportKeyB64,
		popSig
	) as { vault: MasterVaultDto; keyslot: KeyslotEnvelopeDto; mvkB64: string };

	const finResp = await postJson<{
		account_id: string;
		user_pubkey: string;
		session_token: string;
		session_scope: 'full' | 'pending_vault_unlock';
	}>(baseUrl, '/accounts/recover/complete', {
		ceremony_id: chal.ceremony_id,
		vault: created.vault,
		keyslot: created.keyslot,
		opaque_registration_upload_b64: regFin.registrationUploadB64,
		pop_signature_b64: popSig,
		device_label: deviceLabel
	});

	return {
		accountId: finResp.account_id,
		userPubkeyHex: finResp.user_pubkey,
		sessionToken: finResp.session_token,
		sessionScope: finResp.session_scope,
		secretKey: recovered.secretKey,
		publicKey: recovered.publicKey,
		x25519Pubkey: recovered.x25519Pubkey
	};
}
