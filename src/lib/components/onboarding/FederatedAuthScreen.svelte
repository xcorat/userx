<script lang="ts">
	import { untrack } from 'svelte';
	import { loadManualRelayOverride } from '$lib/config/genesis.config';
	import {
		completePendingSetupWithOpaquePin,
		completePendingSetupWithPasskeyPrf,
		getOAuthStartUrl,
		loginWithOpaquePassword,
		loginWithPasskey,
		recoverAccountWithToken,
		registerWithOpaquePassword,
		registerWithPasskey,
		requestMagicLink,
		setupOpaquePin,
		unlockWithOpaquePin,
		type OAuthProvider
	} from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import { toast } from 'svelte-sonner';
	import {
		AlertTriangle,
		ArrowLeft,
		Building2,
		Eye,
		EyeOff,
		Fingerprint,
		KeyRound,
		Lock,
		Mail,
		RefreshCw,
		RotateCcw,
		Settings,
		ShieldAlert,
		Sprout
	} from 'lucide-svelte';

	type FedView =
		| 'hub'
		| 'password'
		| 'passkey'
		| 'magic-link'
		| 'magic-link-sent'
		| 'vault-setup'
		| 'vault-pin-unlock'
		| 'recover';

	interface Props {
		initialMode?: 'signup' | 'login';
		initialPending?: PendingFederatedAuthState | null;
		embedded?: boolean;
		onBackToChoice?: () => void;
		onSwitchToP2p?: () => void;
	}

	let {
		initialMode = 'signup',
		initialPending = null,
		embedded = false,
		onBackToChoice,
		onSwitchToP2p
	}: Props = $props();

	let mode = $state<'signup' | 'login'>(untrack(() => initialMode));
	let pending = $state<PendingFederatedAuthState | null>(untrack(() => initialPending));
	let view = $state<FedView>(
		untrack(() => {
			if (initialPending?.mode === 'setup') return 'vault-setup';
			if (initialPending?.mode === 'unlock') return 'vault-pin-unlock';
			return 'hub';
		})
	);

	let isBusy = $state(false);
	let inlineError = $state<string | null>(null);

	// OPAQUE Password fields
	let username = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let showPassword = $state(false);

	// Passkey fields
	let passkeyUsername = $state('');
	let passkeyLabel = $state('');

	// Magic link fields
	let email = $state('');
	let magicLinkMessage = $state('');

	// Vault PIN setup / unlock fields
	let vaultPin = $state('');
	let confirmVaultPin = $state('');
	let showPin = $state(false);

	// Recovery key reset fields
	let recoveryToken = $state('');
	let newRecoveryPassword = $state('');
	let confirmRecoveryPassword = $state('');

	// Relay override controls
	const initialOverride = loadManualRelayOverride();
	let showRelayConfig = $state(false);
	let relayEndpointInput = $state(initialOverride?.endpointId ?? '');
	let relayUrlsInput = $state(initialOverride?.relayUrls.join(', ') ?? '');
	let rootPubkeyInput = $state(initialOverride?.rootPubkey ?? '');

	let relay = $derived(sessionStore.relayStatus);
	let accounts = $derived(relay?.accounts);
	let isAvailable = $derived(
		Boolean(relay?.connected && relay.httpAvailable && relay.baseUrl && accounts?.enabled)
	);
	let authMethods = $derived(new Set(accounts?.authMethods ?? []));

	let hasPasskey = $derived(authMethods.has('passkey_prf') || authMethods.has('passkey'));
	let hasOpaquePassword = $derived(authMethods.has('opaque_password'));
	let hasMagicLink = $derived(authMethods.has('email_magic_link'));
	let hasGoogle = $derived(authMethods.has('google'));
	let hasFacebook = $derived(authMethods.has('facebook'));
	let hasX = $derived(authMethods.has('x'));

	let hasPinSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'opaque_pin') ?? false
	);
	let hasPrfSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'passkey_prf') ?? false
	);
	let hasPasswordSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'opaque_password') ?? false
	);
	let showModeToggle = $derived(
		view === 'hub' || view === 'password' || view === 'passkey' || view === 'magic-link'
	);

	function switchView(next: FedView) {
		inlineError = null;
		view = next;
	}

	function switchMode(next: 'signup' | 'login') {
		mode = next;
		inlineError = null;
		password = '';
		confirmPassword = '';
	}

	function getCallbackUrl(): string {
		return `${window.location.origin}/auth/callback`;
	}

	function requireRelayBaseUrl(): string {
		const baseUrl = relay?.baseUrl?.trim();
		if (!relay?.connected || !relay.httpAvailable || !baseUrl || !accounts?.enabled) {
			throw new Error('Federated accounts are not enabled on the connected relay.');
		}
		return baseUrl;
	}

	async function handleSaveRelayOverride() {
		const status = await sessionStore.setManualRelayOverride(
			relayEndpointInput,
			relayUrlsInput,
			rootPubkeyInput
		);
		if (status.connected) {
			showRelayConfig = false;
			toast.success(`Connected (${status.endpointId.slice(0, 10)}…)`);
		} else {
			toast.error(status.error ?? 'Failed to reach relay endpoint');
		}
	}

	async function handleResetRelayOverride() {
		relayEndpointInput = '';
		relayUrlsInput = '';
		rootPubkeyInput = '';
		const status = await sessionStore.clearManualRelayOverride();
		if (status.connected) {
			showRelayConfig = false;
			toast.success('Reset relay override');
		} else {
			toast.info(status.error ?? 'Cleared manual relay override');
		}
	}

	async function handlePasswordSubmit(event: SubmitEvent) {
		event.preventDefault();
		inlineError = null;
		const cleanedUsername = username.trim().replace(/^@+/, '');
		if (cleanedUsername.length < 2) {
			inlineError = 'Enter a username with at least 2 characters.';
			return;
		}
		if (password.length < 8) {
			inlineError = 'Password must be at least 8 characters.';
			return;
		}
		if (mode === 'signup' && password !== confirmPassword) {
			inlineError = 'Passwords do not match.';
			return;
		}

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const res =
				mode === 'signup'
					? await registerWithOpaquePassword(baseUrl, cleanedUsername, password)
					: await loginWithOpaquePassword(baseUrl, cleanedUsername, password);
			password = '';
			confirmPassword = '';
			await sessionStore.completeFederatedAuth(res, {
				username: mode === 'signup' ? cleanedUsername : undefined,
				authMethod: 'opaque_password'
			});
			toast.success(
				mode === 'signup'
					? 'Account created! Complete human vouching next.'
					: 'Signed in with OPAQUE password'
			);
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Authentication failed';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handlePasskeySubmit(event: SubmitEvent) {
		event.preventDefault();
		inlineError = null;
		const cleanedUsername = passkeyUsername.trim().replace(/^@+/, '');
		const cleanedLabel = passkeyLabel.trim();

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			if (mode === 'signup') {
				const res = await registerWithPasskey(baseUrl, {
					username: cleanedUsername || undefined,
					label: cleanedLabel || undefined
				});
				if (res.needsPinSetup) {
					pending = {
						mode: 'setup',
						source: 'passkey',
						accountId: res.accountId,
						userPubkeyHex: res.userPubkeyHex,
						sessionToken: res.sessionToken,
						secretKey: res.secretKey,
						publicKey: res.publicKey,
						x25519Pubkey: res.x25519Pubkey,
						username: cleanedUsername || undefined
					};
					vaultPin = '';
					confirmVaultPin = '';
					switchView('vault-setup');
					toast.info('Passkey created — set a Vault PIN to protect your key.');
					return;
				}
				await sessionStore.completeFederatedAuth(res, {
					username: cleanedUsername || undefined,
					authMethod: 'passkey_prf'
				});
				toast.success('Passkey account created! Complete human vouching next.');
			} else {
				const res = await loginWithPasskey(baseUrl, cleanedUsername || undefined);
				if (res.needsPinUnlock) {
					pending = {
						mode: 'unlock',
						source: 'passkey',
						accountId: res.accountId,
						userPubkeyHex: res.userPubkeyHex,
						sessionToken: res.sessionToken,
						username: cleanedUsername || undefined,
						vault: res.vault ?? null,
						keyslots: res.keyslots ?? []
					};
					vaultPin = '';
					switchView('vault-pin-unlock');
					toast.info('Passkey verified — unlock your vault to continue.');
					return;
				}
				await sessionStore.completeFederatedAuth(res, {
					username: cleanedUsername || undefined,
					authMethod: 'passkey_prf'
				});
				toast.success('Signed in with Passkey');
			}
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Passkey authentication failed';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handleMagicLinkSubmit(event: SubmitEvent) {
		event.preventDefault();
		inlineError = null;
		const cleanedEmail = email.trim();
		if (!cleanedEmail || !cleanedEmail.includes('@')) {
			inlineError = 'Enter a valid email address.';
			return;
		}

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const res = await requestMagicLink(baseUrl, cleanedEmail, {
				purpose: mode === 'signup' ? 'signup' : 'login',
				clientRedirect: getCallbackUrl()
			});
			magicLinkMessage =
				res.message ||
				'If an account matches that email, a sign-in link has been sent.';
			switchView('magic-link-sent');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to request magic link';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	function handleOAuthStart(provider: OAuthProvider) {
		inlineError = null;
		try {
			const baseUrl = requireRelayBaseUrl();
			window.location.href = getOAuthStartUrl(baseUrl, provider, getCallbackUrl());
		} catch (err) {
			const msg = err instanceof Error ? err.message : `Unable to start ${provider} sign-in`;
			inlineError = msg;
			toast.error(msg);
		}
	}

	async function handleVaultPinSetup(event: SubmitEvent) {
		event.preventDefault();
		if (!pending) return;
		inlineError = null;
		if (vaultPin.length < 6) {
			inlineError = 'Vault PIN must be at least 6 characters.';
			return;
		}
		if (vaultPin !== confirmVaultPin) {
			inlineError = 'Vault PINs do not match.';
			return;
		}

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const unlocked = pending.secretKey
				? await setupOpaquePin(
						baseUrl,
						pending.sessionToken,
						pending.accountId,
						pending.userPubkeyHex,
						pending.secretKey,
						vaultPin
					)
				: await completePendingSetupWithOpaquePin(
						baseUrl,
						pending.sessionToken,
						pending.accountId,
						vaultPin
					);
			vaultPin = '';
			confirmVaultPin = '';
			await sessionStore.completeFederatedAuth(
				{
					...unlocked,
					publicKey: unlocked.publicKey ?? pending.publicKey,
					x25519Pubkey: unlocked.x25519Pubkey ?? pending.x25519Pubkey
				},
				{
					username: pending.username,
					email: pending.email,
					authMethod: pending.provider ?? pending.source
				}
			);
			toast.success('Vault protected! Complete human vouching next.');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to set up Vault PIN';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handlePendingPasskeySetup() {
		if (!pending) return;
		inlineError = null;
		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const unlocked = await completePendingSetupWithPasskeyPrf(
				baseUrl,
				pending.sessionToken,
				undefined,
				undefined,
				pending.secretKey
			);
			await sessionStore.completeFederatedAuth(unlocked, {
				username: pending.username,
				email: pending.email,
				authMethod: pending.provider ?? 'passkey_prf'
			});
			toast.success('Vault bound to Passkey! Complete human vouching next.');
		} catch (err) {
			const msg =
				err instanceof Error
					? err.message
					: 'Passkey PRF unavailable — use a Vault PIN above.';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handleVaultPinUnlock(event: SubmitEvent) {
		event.preventDefault();
		if (!pending) return;
		inlineError = null;
		if (!vaultPin.trim()) {
			inlineError = 'Enter your Vault PIN.';
			return;
		}

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const unlocked = await unlockWithOpaquePin(baseUrl, pending.sessionToken, vaultPin);
			vaultPin = '';
			await sessionStore.completeFederatedAuth(unlocked, {
				username: pending.username,
				email: pending.email,
				authMethod: pending.provider ?? pending.source
			});
			toast.success('Vault unlocked!');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to unlock with Vault PIN';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handleUnlockWithPasskeyFromPending() {
		inlineError = null;
		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const res = await loginWithPasskey(baseUrl, pending?.username);
			if (res.needsPinUnlock) {
				inlineError = 'Passkey PRF was not returned — enter your Vault PIN instead.';
				return;
			}
			await sessionStore.completeFederatedAuth(res, {
				username: pending?.username,
				email: pending?.email,
				authMethod: 'passkey_prf'
			});
			toast.success('Vault unlocked with Passkey!');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Passkey unlock failed';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}

	async function handleRecoverSubmit(event: SubmitEvent) {
		event.preventDefault();
		inlineError = null;
		const trimmedToken = recoveryToken.trim();
		if (!trimmedToken.startsWith('araliya-recovery:')) {
			inlineError = 'Paste a valid araliya-recovery:v1:... token.';
			return;
		}
		if (newRecoveryPassword.length < 8) {
			inlineError = 'New password must be at least 8 characters.';
			return;
		}
		if (newRecoveryPassword !== confirmRecoveryPassword) {
			inlineError = 'Passwords do not match.';
			return;
		}

		isBusy = true;
		try {
			const baseUrl = requireRelayBaseUrl();
			const res = await recoverAccountWithToken(
				baseUrl,
				trimmedToken,
				newRecoveryPassword
			);
			recoveryToken = '';
			newRecoveryPassword = '';
			confirmRecoveryPassword = '';
			await sessionStore.completeFederatedAuth(res, { authMethod: 'recovery_pop' });
			toast.success('Account recovered and new password set!');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Recovery failed';
			inlineError = msg;
			toast.error(msg);
		} finally {
			isBusy = false;
		}
	}
</script>

<div class={embedded ? 'w-full' : 'mx-auto w-full max-w-lg'}>
	<div class="rounded-3xl border border-[#2b4d8c] bg-[#0d1b36] p-5 text-[#e8f0ff] shadow-2xl shadow-black/30 backdrop-blur-md sm:p-7">
		{#if !embedded}
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3b69b8]/60 bg-[#172e59] px-2.5 py-1 font-mono text-[11px] font-medium text-[#93c5fd]">
					<Building2 class="h-3 w-3" />
					Centralized · Federated Account
				</span>

				<div class="flex items-center gap-3">
					<button
						type="button"
						onclick={() => (showRelayConfig = !showRelayConfig)}
						aria-label="Configure Relay Endpoint"
						class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2f5394] bg-[#0a152b] px-2.5 py-1 text-xs text-[#bfdbfe] transition hover:border-[#60a5fa]"
					>
						<span
							class={`h-1.5 w-1.5 rounded-full ${
								relay?.connected ? 'bg-[#34d399]' : 'bg-[#f87171]'
							}`}
						></span>
						<Settings class="h-3 w-3" />
					</button>

					{#if onBackToChoice}
						<button
							type="button"
							onclick={onBackToChoice}
							class="cursor-pointer text-xs text-[#93c5fd] hover:underline"
						>
							← All options
						</button>
					{/if}
				</div>
			</div>
		{/if}

		{#if showRelayConfig}
			<div class="mb-4 space-y-2.5 rounded-2xl border border-[#2f5394] bg-[#0a152b] p-3.5 text-xs">
				<div class="flex items-center justify-between">
					<span class="font-medium text-[#93c5fd]">Direct Iroh Relay Override</span>
					<span class="font-mono text-xs text-[#bfdbfe]/65">
						mode: {relay?.source ?? 'none'}
					</span>
				</div>
				<input
					type="text"
					bind:value={relayEndpointInput}
					placeholder="EndpointId or iroh1: address"
					autocapitalize="none"
					autocomplete="off"
					class="w-full rounded-lg border border-[#2b4d8c] bg-[#0d1b36] px-3 py-2 font-mono text-xs text-[#e8f0ff] placeholder:text-[#93c5fd]/45 focus:border-[#60a5fa] focus:outline-none"
				/>
				<div class="grid grid-cols-2 gap-2">
					<input
						type="text"
						bind:value={relayUrlsInput}
						placeholder="Relay URLs (optional)"
						autocapitalize="none"
						autocomplete="off"
						class="w-full rounded-lg border border-[#2b4d8c] bg-[#0d1b36] px-3 py-2 font-mono text-xs text-[#e8f0ff] placeholder:text-[#93c5fd]/45 focus:border-[#60a5fa] focus:outline-none"
					/>
					<input
						type="text"
						bind:value={rootPubkeyInput}
						placeholder="Root Pubkey (optional)"
						autocapitalize="none"
						autocomplete="off"
						class="w-full rounded-lg border border-[#2b4d8c] bg-[#0d1b36] px-3 py-2 font-mono text-xs text-[#e8f0ff] placeholder:text-[#93c5fd]/45 focus:border-[#60a5fa] focus:outline-none"
					/>
				</div>
				<div class="flex gap-2">
					<button
						type="button"
						onclick={handleSaveRelayOverride}
						disabled={sessionStore.isConnectingRelay}
						class="flex-1 cursor-pointer rounded-lg bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
					>
						{sessionStore.isConnectingRelay ? 'Probing…' : 'Save & Connect'}
					</button>
					<button
						type="button"
						onclick={handleResetRelayOverride}
						disabled={sessionStore.isConnectingRelay}
						class="cursor-pointer rounded-lg border border-[#2b4d8c] px-3 py-1.5 text-xs text-[#dbeafe] transition hover:bg-[#172e59]"
					>
						Reset
					</button>
				</div>
			</div>
		{/if}

		{#if !isAvailable && !pending}
			<div class="space-y-4 py-2">
				<div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#475569] bg-[#1e293b] text-[#94a3b8]">
					<Lock class="h-5 w-5" />
				</div>
				<div class="space-y-1.5">
					<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
						Federated Accounts Not Enabled
					</h2>
					<p class="text-sm leading-relaxed text-[#b8cceb]">
						{#if !relay?.connected}
							The relay is currently offline. Connect to an accounts-enabled relay or use Classic P2P instead.
						{:else if !relay.httpAvailable}
							This relay is connected without an HTTP accounts endpoint. Use Classic P2P instead.
						{:else}
							This relay does not advertise <span class="font-mono text-[#93c5fd]">--accounts</span> support. Use Classic P2P to generate your own keypair.
						{/if}
					</p>
				</div>

				{#if onSwitchToP2p}
					<button
						type="button"
						onclick={onSwitchToP2p}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10b981] px-4 py-3 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399]"
					>
						<Sprout class="h-4 w-4" />
						Use Classic P2P Instead →
					</button>
				{/if}
			</div>
		{:else}
			{#if showModeToggle}
				<div class="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-[#2b4d8c] bg-[#0a152b] p-1">
					<button
						type="button"
						onclick={() => switchMode('signup')}
						class={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
							mode === 'signup'
								? 'bg-[#1e3a6e] text-white shadow-sm'
								: 'text-[#93c5fd]/75 hover:text-[#e8f0ff]'
						}`}
					>
						Create Account
					</button>
					<button
						type="button"
						onclick={() => switchMode('login')}
						class={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
							mode === 'login'
								? 'bg-[#1e3a6e] text-white shadow-sm'
								: 'text-[#93c5fd]/75 hover:text-[#e8f0ff]'
						}`}
					>
						Sign In
					</button>
				</div>
			{/if}

			{#if inlineError}
				<div class="mb-4 flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-950/50 p-3 text-xs text-red-200">
					<AlertTriangle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
					<span>{inlineError}</span>
				</div>
			{/if}

			{#if view === 'hub'}
				<div class="space-y-4">
					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							{mode === 'signup' ? 'Create Federated Account' : 'Federated Sign-In'}
						</h2>
						<p class="mt-1 text-xs leading-relaxed text-[#b8cceb]">
							Choose an enabled sign-in method. Your identity key remains encrypted client-side before touching the relay.
						</p>
					</div>

					<!-- Primary Methods -->
					<div class="space-y-2.5">
						<button
							type="button"
							disabled={!hasPasskey}
							onclick={() => switchView('passkey')}
							class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
								hasPasskey
									? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
									: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
							}`}
						>
							<div class="flex items-center gap-3">
								<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
									<Fingerprint class="h-4 w-4" />
								</div>
								<div>
									<p class="text-sm font-semibold text-[#f1f6ff]">Passkey</p>
									<p class="text-xs text-[#93c5fd]/80">
										Touch ID, Face ID, or security key (WebAuthn PRF)
									</p>
								</div>
							</div>
							<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
								{hasPasskey ? '→' : 'Not enabled'}
							</span>
						</button>

						<button
							type="button"
							disabled={!hasOpaquePassword}
							onclick={() => switchView('password')}
							class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
								hasOpaquePassword
									? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
									: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
							}`}
						>
							<div class="flex items-center gap-3">
								<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
									<KeyRound class="h-4 w-4" />
								</div>
								<div>
									<p class="text-sm font-semibold text-[#f1f6ff]">Username &amp; Password</p>
									<p class="text-xs text-[#93c5fd]/80">
										OPAQUE password protocol — password never sent
									</p>
								</div>
							</div>
							<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
								{hasOpaquePassword ? '→' : 'Not enabled'}
							</span>
						</button>

						<button
							type="button"
							disabled={!hasMagicLink}
							onclick={() => switchView('magic-link')}
							class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
								hasMagicLink
									? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
									: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
							}`}
						>
							<div class="flex items-center gap-3">
								<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
									<Mail class="h-4 w-4" />
								</div>
								<div>
									<p class="text-sm font-semibold text-[#f1f6ff]">Email Magic Link</p>
									<p class="text-xs text-[#93c5fd]/80">
										One-time sign-in link (paired with PIN or Passkey)
									</p>
								</div>
							</div>
							<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
								{hasMagicLink ? '→' : 'Not enabled'}
							</span>
						</button>
					</div>

					<!-- Social OAuth Providers -->
					<div class="space-y-2 pt-1">
						<p class="font-mono text-[11px] tracking-wider text-[#93c5fd]/70 uppercase">
							Social Providers
						</p>
						<div class="grid grid-cols-3 gap-2">
							<button
								type="button"
								disabled={!hasGoogle}
								onclick={() => handleOAuthStart('google')}
								class={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
									hasGoogle
										? 'cursor-pointer border-[#3b69b8] bg-[#13264a] text-[#f1f6ff] hover:border-[#60a5fa] hover:bg-[#193261]'
										: 'cursor-not-allowed border-[#334155] bg-[#111c30] text-[#94a3b8] opacity-45 grayscale'
								}`}
							>
								<span>Google</span>
								{#if !hasGoogle}
									<span class="font-mono text-[9px] font-normal">Not enabled</span>
								{/if}
							</button>

							<button
								type="button"
								disabled={!hasFacebook}
								onclick={() => handleOAuthStart('facebook')}
								class={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
									hasFacebook
										? 'cursor-pointer border-[#3b69b8] bg-[#13264a] text-[#f1f6ff] hover:border-[#60a5fa] hover:bg-[#193261]'
										: 'cursor-not-allowed border-[#334155] bg-[#111c30] text-[#94a3b8] opacity-45 grayscale'
								}`}
							>
								<span>Facebook</span>
								{#if !hasFacebook}
									<span class="font-mono text-[9px] font-normal">Not enabled</span>
								{/if}
							</button>

							<button
								type="button"
								disabled={!hasX}
								onclick={() => handleOAuthStart('x')}
								class={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
									hasX
										? 'cursor-pointer border-[#3b69b8] bg-[#13264a] text-[#f1f6ff] hover:border-[#60a5fa] hover:bg-[#193261]'
										: 'cursor-not-allowed border-[#334155] bg-[#111c30] text-[#94a3b8] opacity-45 grayscale'
								}`}
							>
								<span>X</span>
								{#if !hasX}
									<span class="font-mono text-[9px] font-normal">Not enabled</span>
								{/if}
							</button>
						</div>
					</div>

					<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#244278] pt-3 text-xs">
						<button
							type="button"
							onclick={() => switchView('recover')}
							class="inline-flex cursor-pointer items-center gap-1 text-[#93c5fd] hover:underline"
						>
							<RotateCcw class="h-3 w-3" />
							Lost password or PIN? Recover with key
						</button>

						{#if onSwitchToP2p}
							<button
								type="button"
								onclick={onSwitchToP2p}
								class="cursor-pointer text-[#6ee7b7] hover:underline"
							>
								Classic P2P →
							</button>
						{/if}
					</div>
				</div>
			{:else if view === 'password'}
				<form onsubmit={handlePasswordSubmit} class="space-y-4">
					<button
						type="button"
						onclick={() => switchView('hub')}
						class="inline-flex cursor-pointer items-center gap-1 text-xs text-[#93c5fd] hover:underline"
					>
						<ArrowLeft class="h-3.5 w-3.5" />
						All federated methods
					</button>

					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							{mode === 'signup' ? 'OPAQUE Sign Up' : 'OPAQUE Sign In'}
						</h2>
						<p class="mt-1 text-xs text-[#b8cceb]">
							Your password is verified via RFC 9807 OPAQUE and unlocks your vault client-side. It never leaves your browser in plaintext.
						</p>
					</div>

					<div class="space-y-3">
						<div class="space-y-1">
							<label for="fed-username" class="block text-xs font-medium text-[#dbeafe]">
								Username
							</label>
							<input
								id="fed-username"
								type="text"
								bind:value={username}
								placeholder="alice"
								required
								minlength={2}
								autocapitalize="none"
								autocomplete="username"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>

						<div class="space-y-1">
							<label for="fed-password" class="block text-xs font-medium text-[#dbeafe]">
								Password {mode === 'signup' ? '(min 8 characters)' : ''}
							</label>
							<div class="relative">
								<input
									id="fed-password"
									type={showPassword ? 'text' : 'password'}
									bind:value={password}
									placeholder="Enter password"
									required
									minlength={8}
									autocomplete={mode === 'signup' ? 'new-password' : 'current-password'}
									class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] py-3 pr-10 pl-4 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
								/>
								<button
									type="button"
									onclick={() => (showPassword = !showPassword)}
									aria-label={showPassword ? 'Hide password' : 'Show password'}
									class="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#93c5fd]/70 hover:text-white"
								>
									{#if showPassword}
										<EyeOff class="h-4 w-4" />
									{:else}
										<Eye class="h-4 w-4" />
									{/if}
								</button>
							</div>
						</div>

						{#if mode === 'signup'}
							<div class="space-y-1">
								<label for="fed-password-confirm" class="block text-xs font-medium text-[#dbeafe]">
									Confirm Password
								</label>
								<input
									id="fed-password-confirm"
									type={showPassword ? 'text' : 'password'}
									bind:value={confirmPassword}
									placeholder="Repeat password"
									required
									minlength={8}
									autocomplete="new-password"
									class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
								/>
							</div>
						{/if}
					</div>

					<button
						type="submit"
						disabled={isBusy}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
					>
						{#if isBusy}
							<RefreshCw class="h-4 w-4 animate-spin" />
							<span>{mode === 'signup' ? 'Creating account…' : 'Signing in…'}</span>
						{:else}
							<span>{mode === 'signup' ? 'Create Account & Continue →' : 'Sign In →'}</span>
						{/if}
					</button>
				</form>
			{:else if view === 'passkey'}
				<form onsubmit={handlePasskeySubmit} class="space-y-4">
					<button
						type="button"
						onclick={() => switchView('hub')}
						class="inline-flex cursor-pointer items-center gap-1 text-xs text-[#93c5fd] hover:underline"
					>
						<ArrowLeft class="h-3.5 w-3.5" />
						All federated methods
					</button>

					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							{mode === 'signup' ? 'Create with Passkey' : 'Sign In with Passkey'}
						</h2>
						<p class="mt-1 text-xs text-[#b8cceb]">
							{#if mode === 'signup'}
								Uses WebAuthn PRF when supported by your device. Otherwise you will set a Vault PIN right after.
							{:else}
								Leave username blank for 1-tap discoverable sign-in, or enter it to scope your passkey.
							{/if}
						</p>
					</div>

					<div class="space-y-3">
						<div class="space-y-1">
							<label for="fed-pk-username" class="block text-xs font-medium text-[#dbeafe]">
								Username <span class="font-normal text-[#93c5fd]/70">(optional)</span>
							</label>
							<input
								id="fed-pk-username"
								type="text"
								bind:value={passkeyUsername}
								placeholder={mode === 'signup'
									? 'alice'
									: 'Leave blank for 1-tap discoverable passkey'}
								autocapitalize="none"
								autocomplete="username"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>

						{#if mode === 'signup'}
							<div class="space-y-1">
								<label for="fed-pk-label" class="block text-xs font-medium text-[#dbeafe]">
									Device Label <span class="font-normal text-[#93c5fd]/70">(optional)</span>
								</label>
								<input
									id="fed-pk-label"
									type="text"
									bind:value={passkeyLabel}
									placeholder="Laptop Touch ID"
									class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
								/>
							</div>
						{/if}
					</div>

					<button
						type="submit"
						disabled={isBusy}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
					>
						{#if isBusy}
							<RefreshCw class="h-4 w-4 animate-spin" />
							<span>Waiting for Passkey…</span>
						{:else}
							<Fingerprint class="h-4 w-4" />
							<span>{mode === 'signup' ? 'Create Passkey →' : 'Continue with Passkey →'}</span>
						{/if}
					</button>
				</form>
			{:else if view === 'magic-link'}
				<form onsubmit={handleMagicLinkSubmit} class="space-y-4">
					<button
						type="button"
						onclick={() => switchView('hub')}
						class="inline-flex cursor-pointer items-center gap-1 text-xs text-[#93c5fd] hover:underline"
					>
						<ArrowLeft class="h-3.5 w-3.5" />
						All federated methods
					</button>

					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							Email Magic Link
						</h2>
						<p class="mt-1 text-xs text-[#b8cceb]">
							We will send a one-time link to your inbox. After verifying, you will set up or enter your Vault PIN or Passkey.
						</p>
					</div>

					<div class="space-y-1">
						<label for="fed-email" class="block text-xs font-medium text-[#dbeafe]">
							Email Address
						</label>
						<input
							id="fed-email"
							type="email"
							bind:value={email}
							placeholder="you@example.com"
							required
							autocomplete="email"
							class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
						/>
					</div>

					<button
						type="submit"
						disabled={isBusy}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
					>
						{#if isBusy}
							<RefreshCw class="h-4 w-4 animate-spin" />
							<span>Sending link…</span>
						{:else}
							<Mail class="h-4 w-4" />
							<span>Send Magic Link →</span>
						{/if}
					</button>
				</form>
			{:else if view === 'magic-link-sent'}
				<div class="space-y-4">
					<div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#3b69b8] bg-[#172e59] text-[#93c5fd]">
						<Mail class="h-5 w-5" />
					</div>
					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							Check your email
						</h2>
						<p class="mt-2 text-sm leading-relaxed text-[#b8cceb]">
							{magicLinkMessage}
						</p>
						{#if email}
							<p class="mt-2 font-mono text-xs text-[#93c5fd]">{email}</p>
						{/if}
					</div>

					<div class="flex gap-2">
						<button
							type="button"
							onclick={() => switchView('magic-link')}
							class="flex-1 cursor-pointer rounded-xl border border-[#2f5394] bg-[#13264a] py-2.5 text-xs font-semibold text-[#dbeafe] hover:bg-[#193261]"
						>
							Resend / Change Email
						</button>
						<button
							type="button"
							onclick={() => switchView('hub')}
							class="flex-1 cursor-pointer rounded-xl border border-[#2f5394] py-2.5 text-xs text-[#93c5fd] hover:bg-[#13264a]"
						>
							All methods
						</button>
					</div>
				</div>
			{:else if view === 'vault-setup'}
				<div class="space-y-4">
					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							Protect Your Key Vault
						</h2>
						<p class="mt-1 text-xs leading-relaxed text-[#b8cceb]">
							Your sign-in succeeded. Set a Vault PIN so only you can encrypt and unlock your non-custodial key vault.
						</p>
					</div>

					<div class="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-950/40 p-3 text-xs text-amber-100">
						<ShieldAlert class="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
						<span>
							<strong>Important:</strong> Your Vault PIN permanently locks after <strong>5 failed attempts</strong>. Save your offline recovery key on the backup step ahead.
						</span>
					</div>

					<form onsubmit={handleVaultPinSetup} class="space-y-3">
						<div class="space-y-1">
							<label for="fed-pin-new" class="block text-xs font-medium text-[#dbeafe]">
								Vault PIN (min 6 characters)
							</label>
							<div class="relative">
								<input
									id="fed-pin-new"
									type={showPin ? 'text' : 'password'}
									bind:value={vaultPin}
									placeholder="Enter PIN"
									required
									minlength={6}
									autocomplete="new-password"
									class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] py-3 pr-10 pl-4 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
								/>
								<button
									type="button"
									onclick={() => (showPin = !showPin)}
									aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
									class="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#93c5fd]/70 hover:text-white"
								>
									{#if showPin}
										<EyeOff class="h-4 w-4" />
									{:else}
										<Eye class="h-4 w-4" />
									{/if}
								</button>
							</div>
						</div>

						<div class="space-y-1">
							<label for="fed-pin-confirm" class="block text-xs font-medium text-[#dbeafe]">
								Confirm Vault PIN
							</label>
							<input
								id="fed-pin-confirm"
								type={showPin ? 'text' : 'password'}
								bind:value={confirmVaultPin}
								placeholder="Repeat PIN"
								required
								minlength={6}
								autocomplete="new-password"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>

						<button
							type="submit"
							disabled={isBusy}
							class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
						>
							{#if isBusy}
								<RefreshCw class="h-4 w-4 animate-spin" />
								<span>Encrypting Vault…</span>
							{:else}
								<span>Set Vault PIN &amp; Continue →</span>
							{/if}
						</button>
					</form>

					{#if pending?.source !== 'passkey' && hasPasskey}
						<div class="border-t border-[#244278] pt-3">
							<button
								type="button"
								disabled={isBusy}
								onclick={handlePendingPasskeySetup}
								class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3b69b8] bg-[#13264a] py-2.5 text-xs font-semibold text-[#dbeafe] transition hover:bg-[#193261] disabled:opacity-50"
							>
								<Fingerprint class="h-4 w-4 text-[#93c5fd]" />
								<span>Or bind with a Passkey (WebAuthn PRF)</span>
							</button>
						</div>
					{/if}
				</div>
			{:else if view === 'vault-pin-unlock'}
				<div class="space-y-4">
					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							Unlock Your Vault
						</h2>
						<p class="mt-1 text-xs leading-relaxed text-[#b8cceb]">
							Your account is verified. Unlock your non-custodial key vault to continue in this session.
						</p>
					</div>

					{#if hasPinSlot || !pending?.keyslots?.length}
						<div class="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-950/35 p-3 text-xs text-amber-100">
							<ShieldAlert class="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
							<span>
								Vault PIN locks permanently after <strong>5 failed attempts</strong>.
							</span>
						</div>

						<form onsubmit={handleVaultPinUnlock} class="space-y-3">
							<div class="space-y-1">
								<label for="fed-pin-unlock" class="block text-xs font-medium text-[#dbeafe]">
									Vault PIN
								</label>
								<div class="relative">
									<input
										id="fed-pin-unlock"
										type={showPin ? 'text' : 'password'}
										bind:value={vaultPin}
										placeholder="Enter your Vault PIN"
										required
										autocomplete="current-password"
										class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] py-3 pr-10 pl-4 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
									/>
									<button
										type="button"
										onclick={() => (showPin = !showPin)}
										aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
										class="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#93c5fd]/70 hover:text-white"
									>
										{#if showPin}
											<EyeOff class="h-4 w-4" />
										{:else}
											<Eye class="h-4 w-4" />
										{/if}
									</button>
								</div>
							</div>

							<button
								type="submit"
								disabled={isBusy}
								class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
							>
								{#if isBusy}
									<RefreshCw class="h-4 w-4 animate-spin" />
									<span>Unlocking…</span>
								{:else}
									<span>Unlock Vault →</span>
								{/if}
							</button>
						</form>
					{:else if !hasPrfSlot && hasPasswordSlot}
						<div class="space-y-3 rounded-xl border border-[#3b69b8] bg-[#13264a] p-4 text-xs text-[#dbeafe]">
							<p>
								This account is protected by an OPAQUE password vault. Sign in with your username and password to unlock it.
							</p>
							<button
								type="button"
								onclick={() => {
									mode = 'login';
									switchView('password');
								}}
								class="w-full cursor-pointer rounded-xl bg-[#2563eb] py-2.5 text-xs font-semibold text-white hover:bg-[#3b82f6]"
							>
								Sign In with Password →
							</button>
						</div>
					{/if}

					{#if hasPrfSlot && hasPasskey}
						<button
							type="button"
							disabled={isBusy}
							onclick={handleUnlockWithPasskeyFromPending}
							class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3b69b8] bg-[#13264a] py-3 text-xs font-semibold text-[#dbeafe] transition hover:bg-[#193261] disabled:opacity-50"
						>
							<Fingerprint class="h-4 w-4 text-[#93c5fd]" />
							<span>Unlock with Passkey</span>
						</button>
					{/if}

					<div class="flex items-center justify-between border-t border-[#244278] pt-3 text-xs">
						<button
							type="button"
							onclick={() => switchView('recover')}
							class="inline-flex cursor-pointer items-center gap-1 text-[#93c5fd] hover:underline"
						>
							<RotateCcw class="h-3 w-3" />
							Forgot PIN? Recover with Recovery Key
						</button>
					</div>
				</div>
			{:else if view === 'recover'}
				<form onsubmit={handleRecoverSubmit} class="space-y-4">
					<button
						type="button"
						onclick={() =>
							switchView(pending?.mode === 'unlock' ? 'vault-pin-unlock' : 'hub')}
						class="inline-flex cursor-pointer items-center gap-1 text-xs text-[#93c5fd] hover:underline"
					>
						<ArrowLeft class="h-3.5 w-3.5" />
						Back
					</button>

					<div>
						<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
							Recover Account
						</h2>
						<p class="mt-1 text-xs text-[#b8cceb]">
							Paste your offline <span class="font-mono text-[#93c5fd]">araliya-recovery:v1:...</span> token to reset access with a new OPAQUE password.
						</p>
					</div>

					<div class="space-y-3">
						<div class="space-y-1">
							<label for="fed-recovery-token" class="block text-xs font-medium text-[#dbeafe]">
								Recovery Key
							</label>
							<input
								id="fed-recovery-token"
								type="password"
								bind:value={recoveryToken}
								placeholder="araliya-recovery:v1:..."
								required
								autocapitalize="none"
								autocomplete="off"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 font-mono text-xs text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>

						<div class="space-y-1">
							<label for="fed-recover-pw" class="block text-xs font-medium text-[#dbeafe]">
								New Password (min 8 characters)
							</label>
							<input
								id="fed-recover-pw"
								type="password"
								bind:value={newRecoveryPassword}
								placeholder="Choose a new password"
								required
								minlength={8}
								autocomplete="new-password"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>

						<div class="space-y-1">
							<label for="fed-recover-pw2" class="block text-xs font-medium text-[#dbeafe]">
								Confirm New Password
							</label>
							<input
								id="fed-recover-pw2"
								type="password"
								bind:value={confirmRecoveryPassword}
								placeholder="Repeat password"
								required
								minlength={8}
								autocomplete="new-password"
								class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
							/>
						</div>
					</div>

					<button
						type="submit"
						disabled={isBusy}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
					>
						{#if isBusy}
							<RefreshCw class="h-4 w-4 animate-spin" />
							<span>Recovering…</span>
						{:else}
							<span>Recover &amp; Set Password →</span>
						{/if}
					</button>
				</form>
			{/if}
		{/if}
	</div>
</div>
