/* tslint:disable */
/* eslint-disable */
/**
 * The `ReadableStreamType` enum.
 *
 * *This API requires the following crate features to be activated: `ReadableStreamType`*
 */

type ReadableStreamType = "bytes";

export class AraliyaWasmApp {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  /**
   * List registered users with cursor pagination. Returns `{ items, nextCursor }`.
   */
  listUsers(limit: number, cursor?: string | null): Promise<any>;
  /**
   * Return current Iroh connection-pool metrics (`{ hits, misses, activeConnections }`).
   */
  poolStats(): Promise<any>;
  /**
   * Fetch a single channel's metadata (including `intro_markdown`). Returns object or `null`.
   */
  getChannel(slug: string): Promise<any>;
  /**
   * Poll relay events after `since_seq` matching `topics` (`EventTopic[]` or JSON string: `"Root"`, `{ User: ... }`, `{ Item: ... }`, `{ Namespace: [...] }`, `{ Domain: { domain, channel } }`). Returns `{ events, nextSeq }`.
   */
  pollEvents(since_seq: number, topics: any, limit: number): Promise<any>;
  /**
   * Create an encrypted group namespace and append its genesis `control_log` entry. Returns `{ groupPubkey, namespaceId, scopeKey }`.
   */
  createGroup(namespace_id: string): Promise<any>;
  /**
   * List `VouchCert` records issued for `subject_pubkey`. Returns an array of vouch info objects.
   */
  listVouches(subject_pubkey: string): Promise<any>;
  /**
   * Sign and submit a `VouchCert` for `subject_pubkey` to the relay. Returns the submitted `VouchCert`.
   */
  submitVouch(subject_pubkey: string, role: string, expires_at_ms?: number | null): Promise<any>;
  /**
   * Read and decrypt a document from a `Group` scope. Returns `Uint8Array` or `null`.
   */
  getGroupDoc(group_pubkey: string, namespace_id: string, doc_namespace: string, key: Uint8Array): Promise<any>;
  /**
   * List registered channels from `store.db`. Returns `{ items, nextCursor }`.
   */
  listChannels(domain?: string | null, status?: string | null, limit?: number | null, cursor?: string | null): Promise<any>;
  /**
   * Encrypt and write a document value inside a `Group` scope (`group_pubkey`, `namespace_id`, `doc_namespace`, `key`).
   */
  putGroupDoc(group_pubkey: string, namespace_id: string, doc_namespace: string, key: Uint8Array, value: Uint8Array): Promise<any>;
  /**
   * Register the unlocked identity on an open-admission relay (or when already admitted). Returns the `UserRegistration` object.
   */
  registerUser(username: string, display_name: string): Promise<any>;
  /**
   * Incrementally sync `user_keychain` and return entry counts (`KeychainSummaryJs`).
   */
  syncKeychain(): Promise<any>;
  /**
   * Verify and sync `root_log` entries after `since_seq` chained from `expected_prev_hash_hex` (empty for genesis). Returns `{ entries, finalHashHex, nextSeq }`.
   */
  syncRootLog(root_pubkey: string, since_seq: number, expected_prev_hash_hex: string, limit: number): Promise<any>;
  /**
   * Return the current head event sequence number matching `topics` (`EventTopic[]` or JSON string).
   */
  eventHeadSeq(topics: any): Promise<any>;
  /**
   * Download and decrypt a binary blob from a `Group` scope by `cid_hex`. Returns `Uint8Array` or `null`.
   */
  getGroupBlob(group_pubkey: string, namespace_id: string, cid_hex: string): Promise<any>;
  /**
   * Read a plaintext document entry from the unlocked user's `UserPublic` scope. Returns `Uint8Array` or `null`.
   */
  getPublicDoc(namespace: string, key: Uint8Array): Promise<any>;
  /**
   * List group memberships visible to the unlocked user.
   */
  listMyGroups(): Promise<any>;
  /**
   * Encrypt and upload a binary blob inside a `Group` scope. Returns the content CID hex string.
   */
  putGroupBlob(group_pubkey: string, namespace_id: string, bytes: Uint8Array): Promise<any>;
  /**
   * Append an encrypted, signed LWW-Map CRDT `Set` delta in a `Group` scope. Returns the new delta seq.
   */
  putGroupCrdt(group_pubkey: string, namespace_id: string, crdt_namespace: string, key: string, value_bytes: Uint8Array): Promise<any>;
  /**
   * Write a plaintext document entry in the unlocked user's `UserPublic` scope.
   */
  putPublicDoc(namespace: string, key: Uint8Array, value: Uint8Array): Promise<any>;
  /**
   * Update the unlocked user's public `username` and `display_name`. Returns the updated `UserRegistration` object.
   */
  updateProfile(username: string, display_name: string): Promise<any>;
  /**
   * Read and decrypt a document entry from the unlocked user's `UserPrivate` scope. Returns `Uint8Array` or `null`.
   */
  getPrivateDoc(namespace: string, key: Uint8Array): Promise<any>;
  /**
   * Fetch a plaintext blob from `UserPublic` / public scope by `cid_hex`. Returns `Uint8Array` or `null`.
   */
  getPublicBlob(cid_hex: string): Promise<any>;
  /**
   * Encrypt and write a document entry in the unlocked user's `UserPrivate` scope.
   */
  putPrivateDoc(namespace: string, key: Uint8Array, value: Uint8Array): Promise<any>;
  /**
   * Upload an immutable plaintext blob pinned to the unlocked user's `UserPublic` scope. Returns the CID hex string.
   */
  putPublicBlob(bytes: Uint8Array): Promise<any>;
  /**
   * Fetch (and for private/group scopes, decrypt and tally locally) results for question `cid_hex`.
   */
  qnaGetResults(cid_hex: string): Promise<any>;
  /**
   * Sync and decrypt up to 200 CRDT deltas after `since_seq` in a `Group` scope. Returns `{ snapshot, nextSeq }`.
   */
  syncGroupCrdt(group_pubkey: string, namespace_id: string, crdt_namespace: string, since_seq: number): Promise<any>;
  /**
   * Fetch and decrypt a blob from the unlocked user's `UserPrivate` scope by `cid_hex`. Returns `Uint8Array` or `null`.
   */
  getPrivateBlob(cid_hex: string): Promise<any>;
  /**
   * Sign a `VouchCert` locally and wrap it in a portable `VouchCard` token. Returns `{ cert, vouchCardToken }`.
   */
  issueVouchCard(subject_pubkey: string, role: string, root_pubkey?: string | null, relay_endpoint_id?: string | null, relay_peer_address?: string | null, expires_at_ms?: number | null): Promise<any>;
  /**
   * Sign a `VouchCert` locally for `subject_pubkey` without submitting it to the relay. `role` is a `VouchRole` string; `expires_at_ms` is optional Unix ms.
   */
  issueVouchCert(subject_pubkey: string, role: string, expires_at_ms?: number | null): Promise<any>;
  /**
   * Encrypt and upload a blob pinned to the unlocked user's `UserPrivate` scope. Returns the CID hex string.
   */
  putPrivateBlob(bytes: Uint8Array): Promise<any>;
  /**
   * Fetch and (if private/group) decrypt a single Q&A question by `cid_hex`. Returns `QuestionDto` or `null`.
   */
  qnaGetQuestion(cid_hex: string): Promise<any>;
  /**
   * Submit or replace the unlocked user's response for `cid_hex`. `selected_leaf_hexes` is an array (or JSON string) of `qa-cid/v1` leaf hex strings.
   */
  qnaPutResponse(cid_hex: string, selected_leaf_hexes: any): Promise<any>;
  /**
   * Encrypt `plaintext_json` with the unlocked user's private DEK (`araliya-local-draft/v1` AAD) for local storage. Returns a base64url string.
   */
  sealLocalDraft(plaintext_json: string): Promise<any>;
  /**
   * Fetch a hydrated campaign flow (`{ campaign, questions }`) from a channel DB, or `null`.
   */
  getCampaignFlow(channel_slug: string, id_or_slug: string): Promise<any>;
  /**
   * Return all hidden-item rows from the unlocked user's private store.
   */
  listHiddenItems(): Promise<any>;
  /**
   * List comments on question `cid_hex` with optional pagination. Returns `{ items, nextCursor }`.
   */
  qnaListComments(cid_hex: string, limit?: number | null, cursor?: string | null): Promise<any>;
  /**
   * Store a public or private profile field (`field_key`, JSON string value) for the unlocked user. Returns the saved profile field row.
   */
  setProfileField(field_key: string, value_json: string, is_public: boolean): Promise<any>;
  /**
   * Sign, submit to the relay, and wrap a `VouchCert` in a portable `VouchCard` token. Returns `{ cert, vouchCardToken }`.
   */
  submitVouchCard(subject_pubkey: string, role: string, root_pubkey?: string | null, relay_endpoint_id?: string | null, relay_peer_address?: string | null, expires_at_ms?: number | null): Promise<any>;
  /**
   * Unlock an [`EncryptedKeyVault`] JSON string with `password` and install into memory.
   */
  unlockWithVault(vault_json: string, password: string): Promise<any>;
  /**
   * Look up a registered user by `pubkey`. Returns the `UserRegistration` object or `null`.
   */
  getUserByPubkey(pubkey: string): Promise<any>;
  /**
   * Grant `member_pubkey` (with X25519 key `member_x25519_pubkey`) a `NamespaceRole` (`"admin"`, `"writer"`, or `"reader"`) and wrap the active group DEK. Returns the new `control_log` seq.
   */
  grantGroupMember(group_pubkey: string, namespace_id: string, member_pubkey: string, member_x25519_pubkey: string, role: string): Promise<any>;
  /**
   * Create a comment on question `cid_hex` (encrypted client-side for private/group questions). Returns the created comment DTO.
   */
  qnaCreateComment(cid_hex: string, body: string): Promise<any>;
  /**
   * Delete a comment authored by the unlocked user by UUID string `comment_id`.
   */
  qnaDeleteComment(comment_id: string): Promise<any>;
  /**
   * List Q&A questions matching `filter` (`{ scope?, parentCid?, campaignId?, authorPubkey?, prevCid?, limit?, cursor? }`, or `null`). Returns `{ items, nextCursor }`.
   */
  qnaListQuestions(filter: any): Promise<any>;
  /**
   * Start a background cursor event poller (defaults to `3000` ms interval; auto-pauses while `document.hidden` is `true`). `topics` uses the `EventTopic[]` format; optional `channel` targets a channel DB's isolated event log.
   */
  startEventPoller(topics: any, interval_ms: number | null | undefined, on_batch: Function, on_error?: Function | null, channel?: string | null): Promise<any>;
  /**
   * Incrementally sync up to 200 encrypted rows into the in-memory cache for `table_name` in `UserPrivate`. Returns `{ applied, latestSeq }`.
   */
  syncPrivateTable(table_name: string): Promise<any>;
  /**
   * Decrypt a base64url string produced by `sealLocalDraft` back into its UTF-8 JSON string.
   */
  unsealLocalDraft(sealed_b64: string): Promise<any>;
  /**
   * Check whether a valid `InitialApproval` vouch exists on the relay for the unlocked user. Returns the vouch info object or `null`.
   */
  checkInitialVouch(): Promise<any>;
  /**
   * Fetch aggregated results for a question inside a channel DB.
   */
  getChannelResults(channel_slug: string, question_cid_hex: string): Promise<any>;
  /**
   * Fetch the published `PublicManifest` for `user_pubkey` (or `null`).
   */
  getPublicManifest(user_pubkey: string): Promise<any>;
  /**
   * Create a Q&A question. `input` is `{ text, answers, multiple?, scope?, parentCid?, position?, campaignId?, prevCid?, saltHex?, hashVersion? }` (`scope`: `"pub"`, `"prv"`, or `{ group: { groupPubkey, namespaceId } }`). Returns `{ item, created }`.
   */
  qnaCreateQuestion(input: any): Promise<any>;
  /**
   * Fetch the unlocked user's response for `cid_hex` (or `null`).
   */
  qnaGetMyResponse(cid_hex: string): Promise<any>;
  /**
   * Redact a Q&A question authored by the unlocked user. Returns the updated `QuestionDto`.
   */
  qnaRedactQuestion(cid_hex: string): Promise<any>;
  /**
   * Revoke `revoked_pubkey` and rotate to a fresh group epoch DEK. `remaining_members_json` is a JSON array of `[pubkey, x25519Pubkey]` pairs. Returns the new `control_log` seq.
   */
  revokeGroupMember(group_pubkey: string, namespace_id: string, revoked_pubkey: string, remaining_members_json: string): Promise<any>;
  /**
   * Save a private user preference (`pref_key`, JSON string value). Returns the saved preference row.
   */
  setUserPreference(pref_key: string, value_json: string): Promise<any>;
  /**
   * Fetch the latest `EndpointBinding` for `user_pubkey` (or `null`).
   */
  getEndpointBinding(user_pubkey: string): Promise<any>;
  /**
   * Return the unlocked user's private onboarding state row (or `null`).
   */
  getOnboardingState(): Promise<any>;
  /**
   * Look up a registered user by `username`. Returns the `UserRegistration` object or `null`.
   */
  getUserByUsername(username: string): Promise<any>;
  /**
   * Return all decrypted private preference rows for the unlocked user.
   */
  getUserPreferences(): Promise<any>;
  /**
   * Submit a response to a question inside a channel DB.
   */
  putChannelResponse(channel_slug: string, question_cid_hex: string, selected_leaf_hexes: any): Promise<any>;
  /**
   * Publish a signed `EndpointBinding` mapping the unlocked user to a JSON array of endpoint address strings at monotonic `seq`.
   */
  putEndpointBinding(endpoints_json: string, seq: number): Promise<any>;
  /**
   * Submit a peer vouch request to `voucher_pubkey` (no-paste-back admission flow). Returns the `VouchRequest` object.
   */
  submitVouchRequest(voucher_pubkey: string, requested_handle: string | null | undefined, expires_at_ms: number): Promise<any>;
  /**
   * Dismiss a pending incoming vouch request from `subject_pubkey`. Returns the updated `VouchRequest` object.
   */
  dismissVouchRequest(subject_pubkey: string): Promise<any>;
  /**
   * List comments on a question inside a channel DB. Returns `{ items, nextCursor }`.
   */
  listChannelComments(channel_slug: string, question_cid_hex: string, limit?: number | null, cursor?: string | null): Promise<any>;
  /**
   * Post a comment on a question inside a channel DB.
   */
  createChannelComment(channel_slug: string, question_cid_hex: string, body: string): Promise<any>;
  /**
   * Return cached decrypted rows for `table_name` in `UserPrivate` as `{ rowIdHex, payloadUtf8, payloadBase64 }[]`.
   */
  getPrivateTableRows(table_name: string): Promise<any>;
  /**
   * List campaigns inside a routed channel DB. Returns `{ items, nextCursor }`.
   */
  listChannelCampaigns(channel_slug: string, status?: string | null, limit?: number | null, cursor?: string | null): Promise<any>;
  /**
   * List questions stored inside a specific channel DB. Returns `{ items, nextCursor }`.
   */
  listChannelQuestions(channel_slug: string, filter_js: any): Promise<any>;
  /**
   * List vouch requests submitted by the unlocked user. Returns an array of `VouchRequest` objects.
   */
  listMyVouchRequests(): Promise<any>;
  /**
   * Delete the unlocked user's response for `cid_hex`.
   */
  qnaDeleteMyResponse(cid_hex: string): Promise<any>;
  /**
   * Unlock a user identity from a base64 Ed25519 secret key over the existing transport.
   */
  unlockWithSecretKey(secret_key_b64: string): Promise<any>;
  /**
   * Delete the unlocked user's own public response to a question inside a channel DB.
   */
  deleteChannelResponse(channel_slug: string, question_cid_hex: string): Promise<any>;
  /**
   * Export recovery key & base64 secret key from the unlocked in-memory `UserSession`.
   */
  exportRecoveryPayload(): Promise<any>;
  /**
   * Fetch the unlocked user's own response to a question inside a channel DB, or `null`.
   */
  getMyChannelResponse(channel_slug: string, question_cid_hex: string): Promise<any>;
  /**
   * Publish a signed `PublicManifest` with `PublicProfileSummary` JSON and a `{ [name]: value }` namespaces map JSON. Returns the manifest.
   */
  publishPublicManifest(profile_json: string, namespaces_json: string): Promise<any>;
  /**
   * Record completion state for an onboarding step in the user's private store. Returns the updated onboarding state row.
   */
  completeOnboardingStep(step_cursor: string, completed_item_cid_hex: string | null | undefined, completed: boolean): Promise<any>;
  /**
   * List active unaddressed open vouch requests across the relay.
   */
  listOpenVouchRequests(limit?: number | null): Promise<any>;
  /**
   * Register the unlocked identity using an `araliya-vouch-card:v1:...` token, `VouchCard` JSON, or `VouchCert` JSON. Returns the `UserRegistration` object.
   */
  registerWithVouchCard(username: string, display_name: string, vouch_token_or_json: string): Promise<any>;
  /**
   * Return the public profile fields published by `user_pubkey`.
   */
  getPublicProfileFields(user_pubkey: string): Promise<any>;
  /**
   * Store an answer to a public question as public (`is_public = true`) or private (`UserPrivate` `qna_private_responses`). Returns the saved row.
   */
  qnaSetAnswerVisibility(cid_hex: string, selected_leaf_hexes: any, is_public: boolean): Promise<any>;
  /**
   * Submit or update an unaddressed open vouch request in the network-wide pool.
   */
  submitOpenVouchRequest(requested_handle: string | null | undefined, expires_at_ms: number): Promise<any>;
  /**
   * Return all decrypted private profile field rows for the unlocked user.
   */
  getPrivateProfileFields(): Promise<any>;
  /**
   * Fetch the unlocked user's private answer row on a public question (or `null`).
   */
  qnaGetMyPrivateResponse(cid_hex: string): Promise<any>;
  /**
   * Withdraw the unlocked user's pending unaddressed open vouch request.
   */
  withdrawOpenVouchRequest(): Promise<any>;
  /**
   * List pending incoming vouch requests targeting the unlocked user. Returns an array of `VouchRequest` objects.
   */
  listIncomingVouchRequests(): Promise<any>;
  /**
   * Unlock a user identity from raw 32-byte Ed25519 secret bytes (for session quick-unlock).
   */
  unlockWithSecretKeyBytes(secret_key_bytes: Uint8Array): Promise<any>;
  /**
   * List all decrypted private answer rows stored by the unlocked user.
   */
  qnaListMyPrivateResponses(): Promise<any>;
  /**
   * Register the unlocked identity using a valid `InitialApproval` vouch already submitted on the relay. Returns `{ user, vouch }`.
   */
  registerWithSubmittedVouch(username: string, display_name: string): Promise<any>;
  /**
   * Drop active `UserSession`, wipe decrypted caches & group sessions, and stay connected anonymously.
   */
  lock(): Promise<any>;
  /**
   * Alias for [`lock`](Self::lock).
   */
  logout(): Promise<any>;
  /**
   * Connect once to the relay Iroh endpoint (anonymous read-only until `unlock*` is called).
   * `config` accepts a `relayPeer` string or `{ relayPeer, localOnly?, relayUrls?, onlineTimeoutMs?, maxFrameBytes? }` (also accepts `relayEndpointId` and snake_case aliases).
   */
  static connect(config: any): Promise<any>;
  /**
   * Return `{ userPubkey, x25519Pubkey, transportPeerId } | null`.
   */
  identity(): any;
  /**
   * Add an item CID to the unlocked user's private hidden-items list. Returns the saved row.
   */
  hideItem(item_cid_hex: string, reason?: string | null): Promise<any>;
}

export class IntoUnderlyingByteSource {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  pull(controller: ReadableByteStreamController): Promise<any>;
  start(controller: ReadableByteStreamController): void;
  cancel(): void;
  readonly autoAllocateChunkSize: number;
  readonly type: ReadableStreamType;
}

export class IntoUnderlyingSink {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  abort(reason: any): Promise<any>;
  close(): Promise<any>;
  write(chunk: any): Promise<any>;
}

export class IntoUnderlyingSource {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  pull(controller: ReadableStreamDefaultController): Promise<any>;
  cancel(): void;
}

export class WasmEventPoller {
  private constructor();
  free(): void;
  [Symbol.dispose](): void;
  /**
   * Return `true` while the background polling loop is active.
   */
  isRunning(): boolean;
  /**
   * Replace the polled topic filter. `topics` is a JSON array string or array of `EventTopic` values (`"Root"`, `{ User: ... }`, `{ Item: ... }`, `{ Namespace: [...] }`, `{ Domain: { domain, channel } }`).
   */
  updateTopics(topics: any): void;
  /**
   * Stop background event polling. Also invoked automatically on drop.
   */
  stop(): void;
  /**
   * Return the latest processed event sequence cursor.
   */
  cursor(): number;
}

/**
 * Compute the canonical `qa-cid/v1` hex leaf hash for an answer string.
 */
export function answerLeafHex(answer_text: string): string;

/**
 * Wrap a base64 Ed25519 secret key in a versioned password-encrypted [`EncryptedKeyVault`].
 */
export function createKeyVault(secret_key_b64: string, password: string): any;

/**
 * Create a `MasterVaultV2` + OPAQUE (`opaque_password` or `opaque_pin`) keyslot.
 */
export function createMasterVaultWithOpaque(account_id: string, vault_id: string, slot_id: string, slot_type_str: string, secret_key_b64: string, export_key_b64: string, pop_signature_b64: string): any;

/**
 * Create a `MasterVaultV2` + `passkey_prf` keyslot from WebAuthn PRF output bytes.
 */
export function createMasterVaultWithPrf(account_id: string, vault_id: string, slot_id: string, passkey_cred_id_b64: string, prf_eval_salt_b64: string, secret_key_b64: string, prf_output_bytes: Uint8Array, pop_signature_b64: string): any;

/**
 * Decode an `araliya-vouch-card:v1:...` token, `VouchCard` JSON, or `VouchCert` JSON and inspect validity.
 */
export function decodeVouchCard(vouch_token_or_json: string): any;

/**
 * Decrypt a password-encrypted secret key blob back into base64 secret key.
 */
export function decryptSecretKey(encrypted_blob: string, password: string): string;

/**
 * Derive the canonical base64url public key from a base64 secret key.
 */
export function derivePublicKey(secret_key_b64: string): string;

/**
 * Compute the deterministic RP-scoped 32-byte WebAuthn PRF input salt.
 */
export function deriveWebAuthnPrfSalt(rp_id: string): Uint8Array;

/**
 * Encrypt a base64 Ed25519 secret key with `password` (`PBKDF2-HMAC-SHA256` + `AES-256-GCM`).
 */
export function encryptSecretKey(secret_key_b64: string, password: string): string;

/**
 * Export a checksummed `araliya-recovery:v1:...` token from a base64 secret key.
 */
export function exportRecoveryKey(secret_key_b64: string): string;

/**
 * Generate a fresh Ed25519 identity keypair `{ secretKey, publicKey, x25519Pubkey }`.
 */
export function generateKeypair(): any;

/**
 * Generate a random 32-byte Ed25519 secret key as standard base64 (helper).
 */
export function generateSecretKey(): string;

/**
 * Import a checksummed `araliya-recovery:v1:...` token and return `{ secretKey, publicKey, x25519Pubkey }`.
 */
export function importRecoveryKey(recovery_key: string): any;

export function init_panic_hook(): void;

/**
 * Finish client-side RFC 9807 OPAQUE login using the frozen Argon2id KSF.
 */
export function opaqueLoginFinish(state_json: string, secret: string, credential_response_b64: string): any;

/**
 * Start client-side RFC 9807 OPAQUE login (password or Vault PIN).
 */
export function opaqueLoginStart(secret: string): any;

/**
 * Finish client-side RFC 9807 OPAQUE registration using the frozen Argon2id KSF.
 */
export function opaqueRegisterFinish(state_json: string, secret: string, registration_response_b64: string): any;

/**
 * Start client-side RFC 9807 OPAQUE registration (password or Vault PIN).
 */
export function opaqueRegisterStart(secret: string): any;

/**
 * Sign an account Proof-of-Possession challenge (`araliya-account-pop/v1\0`).
 */
export function signAccountPop(secret_key_b64: string, purpose: string, ceremony_id: string, pop_nonce_b64: string, timestamp_ms: number): string;

/**
 * Unlock an [`EncryptedKeyVault`] JSON string and return `{ secretKey, publicKey, x25519Pubkey }`.
 */
export function unlockKeyVault(vault_json: string, password: string): any;

/**
 * Decrypt `MasterVaultV2` directly using a cached 32-byte `mvk` (e.g. non-PRF IndexedDB cache).
 */
export function unlockMasterVaultWithMvk(vault_json: string, mvk_bytes: Uint8Array): any;

/**
 * Unwrap `mvk` using an OPAQUE `export_key` and decrypt `MasterVaultV2`.
 */
export function unwrapMasterVaultWithOpaque(vault_json: string, keyslot_json: string, export_key_b64: string): any;

/**
 * Unwrap `mvk` using WebAuthn PRF output bytes and decrypt `MasterVaultV2`.
 */
export function unwrapMasterVaultWithPrf(vault_json: string, keyslot_json: string, prf_output_bytes: Uint8Array): any;

/**
 * Wrap an existing `mvk` into a new OPAQUE (`opaque_password` or `opaque_pin`) keyslot.
 */
export function wrapMvkKeyslotWithOpaque(account_id: string, user_pubkey_hex: string, vault_id: string, slot_id: string, slot_type_str: string, mvk_b64: string, export_key_b64: string): any;

/**
 * Wrap an existing `mvk` into a new `passkey_prf` keyslot.
 */
export function wrapMvkKeyslotWithPrf(account_id: string, user_pubkey_hex: string, vault_id: string, slot_id: string, passkey_cred_id_b64: string, prf_eval_salt_b64: string, mvk_b64: string, prf_output_bytes: Uint8Array): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly __wbg_araliyawasmapp_free: (a: number, b: number) => void;
  readonly __wbg_wasmeventpoller_free: (a: number, b: number) => void;
  readonly answerLeafHex: (a: number, b: number, c: number) => void;
  readonly araliyawasmapp_checkInitialVouch: (a: number) => number;
  readonly araliyawasmapp_completeOnboardingStep: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
  readonly araliyawasmapp_connect: (a: number) => number;
  readonly araliyawasmapp_createChannelComment: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_createGroup: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_deleteChannelResponse: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_dismissVouchRequest: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_eventHeadSeq: (a: number, b: number) => number;
  readonly araliyawasmapp_exportRecoveryPayload: (a: number) => number;
  readonly araliyawasmapp_getCampaignFlow: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_getChannel: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getChannelResults: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_getEndpointBinding: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getGroupBlob: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_getGroupDoc: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
  readonly araliyawasmapp_getMyChannelResponse: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_getOnboardingState: (a: number) => number;
  readonly araliyawasmapp_getPrivateBlob: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getPrivateDoc: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_getPrivateProfileFields: (a: number) => number;
  readonly araliyawasmapp_getPrivateTableRows: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getPublicBlob: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getPublicDoc: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_getPublicManifest: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getPublicProfileFields: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getUserByPubkey: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getUserByUsername: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_getUserPreferences: (a: number) => number;
  readonly araliyawasmapp_grantGroupMember: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => number;
  readonly araliyawasmapp_hideItem: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_identity: (a: number, b: number) => void;
  readonly araliyawasmapp_issueVouchCard: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => number;
  readonly araliyawasmapp_issueVouchCert: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_listChannelCampaigns: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
  readonly araliyawasmapp_listChannelComments: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
  readonly araliyawasmapp_listChannelQuestions: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_listChannels: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
  readonly araliyawasmapp_listHiddenItems: (a: number) => number;
  readonly araliyawasmapp_listIncomingVouchRequests: (a: number) => number;
  readonly araliyawasmapp_listMyGroups: (a: number) => number;
  readonly araliyawasmapp_listMyVouchRequests: (a: number) => number;
  readonly araliyawasmapp_listOpenVouchRequests: (a: number, b: number) => number;
  readonly araliyawasmapp_listUsers: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_listVouches: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_lock: (a: number) => number;
  readonly araliyawasmapp_pollEvents: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_poolStats: (a: number) => number;
  readonly araliyawasmapp_publishPublicManifest: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_putChannelResponse: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
  readonly araliyawasmapp_putEndpointBinding: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_putGroupBlob: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_putGroupCrdt: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => number;
  readonly araliyawasmapp_putGroupDoc: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => number;
  readonly araliyawasmapp_putPrivateBlob: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_putPrivateDoc: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_putPublicBlob: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_putPublicDoc: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_qnaCreateComment: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_qnaCreateQuestion: (a: number, b: number) => number;
  readonly araliyawasmapp_qnaDeleteComment: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaDeleteMyResponse: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaGetMyPrivateResponse: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaGetMyResponse: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaGetQuestion: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaGetResults: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaListComments: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
  readonly araliyawasmapp_qnaListMyPrivateResponses: (a: number) => number;
  readonly araliyawasmapp_qnaListQuestions: (a: number, b: number) => number;
  readonly araliyawasmapp_qnaPutResponse: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_qnaRedactQuestion: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_qnaSetAnswerVisibility: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_registerUser: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_registerWithSubmittedVouch: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_registerWithVouchCard: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_revokeGroupMember: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => number;
  readonly araliyawasmapp_sealLocalDraft: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_setProfileField: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
  readonly araliyawasmapp_setUserPreference: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_startEventPoller: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_submitOpenVouchRequest: (a: number, b: number, c: number, d: number) => number;
  readonly araliyawasmapp_submitVouch: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_submitVouchCard: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number) => number;
  readonly araliyawasmapp_submitVouchRequest: (a: number, b: number, c: number, d: number, e: number, f: number) => number;
  readonly araliyawasmapp_syncGroupCrdt: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
  readonly araliyawasmapp_syncKeychain: (a: number) => number;
  readonly araliyawasmapp_syncPrivateTable: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_syncRootLog: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => number;
  readonly araliyawasmapp_unlockWithSecretKey: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_unlockWithSecretKeyBytes: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_unlockWithVault: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_unsealLocalDraft: (a: number, b: number, c: number) => number;
  readonly araliyawasmapp_updateProfile: (a: number, b: number, c: number, d: number, e: number) => number;
  readonly araliyawasmapp_withdrawOpenVouchRequest: (a: number) => number;
  readonly createKeyVault: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly createMasterVaultWithOpaque: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => void;
  readonly createMasterVaultWithPrf: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number) => void;
  readonly decodeVouchCard: (a: number, b: number, c: number) => void;
  readonly decryptSecretKey: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly derivePublicKey: (a: number, b: number, c: number) => void;
  readonly deriveWebAuthnPrfSalt: (a: number, b: number) => number;
  readonly encryptSecretKey: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly exportRecoveryKey: (a: number, b: number, c: number) => void;
  readonly generateKeypair: (a: number) => void;
  readonly generateSecretKey: (a: number) => void;
  readonly importRecoveryKey: (a: number, b: number, c: number) => void;
  readonly init_panic_hook: () => void;
  readonly opaqueLoginFinish: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
  readonly opaqueLoginStart: (a: number, b: number, c: number) => void;
  readonly opaqueRegisterFinish: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
  readonly opaqueRegisterStart: (a: number, b: number, c: number) => void;
  readonly signAccountPop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => void;
  readonly unlockKeyVault: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly unlockMasterVaultWithMvk: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly unwrapMasterVaultWithOpaque: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
  readonly unwrapMasterVaultWithPrf: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
  readonly wasmeventpoller_cursor: (a: number) => number;
  readonly wasmeventpoller_isRunning: (a: number) => number;
  readonly wasmeventpoller_stop: (a: number) => void;
  readonly wasmeventpoller_updateTopics: (a: number, b: number, c: number) => void;
  readonly wrapMvkKeyslotWithOpaque: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number) => void;
  readonly wrapMvkKeyslotWithPrf: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number, q: number) => void;
  readonly araliyawasmapp_logout: (a: number) => number;
  readonly __wbg_intounderlyingbytesource_free: (a: number, b: number) => void;
  readonly __wbg_intounderlyingsink_free: (a: number, b: number) => void;
  readonly __wbg_intounderlyingsource_free: (a: number, b: number) => void;
  readonly intounderlyingbytesource_autoAllocateChunkSize: (a: number) => number;
  readonly intounderlyingbytesource_cancel: (a: number) => void;
  readonly intounderlyingbytesource_pull: (a: number, b: number) => number;
  readonly intounderlyingbytesource_start: (a: number, b: number) => void;
  readonly intounderlyingbytesource_type: (a: number) => number;
  readonly intounderlyingsink_abort: (a: number, b: number) => number;
  readonly intounderlyingsink_close: (a: number) => number;
  readonly intounderlyingsink_write: (a: number, b: number) => number;
  readonly intounderlyingsource_cancel: (a: number) => void;
  readonly intounderlyingsource_pull: (a: number, b: number) => number;
  readonly ring_core_0_17_14__bn_mul_mont: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
  readonly __wasm_bindgen_func_elem_16886: (a: number, b: number, c: number) => void;
  readonly __wasm_bindgen_func_elem_16870: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_16827: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_16810: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_9459: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_9440: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_5143: (a: number, b: number, c: number) => void;
  readonly __wasm_bindgen_func_elem_4601: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_9516: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_9485: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_8345: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_8336: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_10240: (a: number, b: number, c: number) => void;
  readonly __wasm_bindgen_func_elem_10195: (a: number, b: number) => void;
  readonly __wasm_bindgen_func_elem_20020: (a: number, b: number, c: number, d: number) => void;
  readonly __wbindgen_export: (a: number, b: number) => number;
  readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_export3: (a: number) => void;
  readonly __wbindgen_export4: (a: number, b: number, c: number) => void;
  readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
  readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
