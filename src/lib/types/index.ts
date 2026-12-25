/**
 * Core domain types for the `userx` application (wired to `araliya-net-wasm`).
 */

export type FieldVisibility = 'private' | 'public';

export type OnboardingStep =
	| 'unlock'
	| 'welcome'
	| 'keypair'
	| 'vouch'
	| 'vouch-expired'
	| 'details'
	| 'demo-public'
	| 'demo-sponsored'
	| 'ask-first'
	| 'feed';

export type AdmissionStatus = 'unknown' | 'admitted' | 'pending-vouch' | 'expired' | 'open';

export interface PendingVouchRequest {
	subjectPubkey: string;
	voucherPubkey: string | null;
	voucherHandle: string | null;
	createdAtMs: number;
	expiresAtMs: number;
	reason?: 'expired' | 'declined' | null;
	isOpenPool?: boolean;
}

export interface StagedOnboardingDraft {
	username: string;
	usernamePublic: boolean;
	realName: string;
	realNamePublic: boolean;
	dateOfBirth: string;
	dateOfBirthPublic: boolean;
	pronouns: string;
	pronounsPublic: boolean;
}

export interface VouchCertInfo {
	subjectPubkey: string;
	voucherPubkey: string;
	role: string;
	issuedAtMs: number;
	expiresAtMs: number | null;
	isValid: boolean;
	isExpired: boolean;
}

export interface IssuedVouchCard {
	cert: VouchCertInfo;
	vouchCardToken: string;
}

export interface VouchRequestItem {
	subjectPubkey: string;
	voucherPubkey: string;
	requestedHandle: string | null;
	createdAtMs: number;
	expiresAtMs: number;
	status: 'pending' | 'approved' | 'declined';
}

export interface OpenVouchRequestItem {
	subjectPubkey: string;
	requestedHandle: string | null;
	createdAtMs: number;
	expiresAtMs: number;
	status: 'pending' | 'approved' | 'withdrawn';
}

export type KeyCustodyMode = 'federated' | 'manual-no-store';

export interface FederatedMasterVault {
	vault_id: string;
	account_id: string;
	user_pubkey: string;
	vault_version: number;
	aead_alg: 'xchacha20poly1305' | 'aes256gcm';
	mvk_key_id_b64: string;
	encrypted_ik_sk_b64: string;
	pop_signature_b64: string;
}

export interface FederatedKeyslotEnvelope {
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

export interface FederatedSessionInfo {
	accountId: string;
	sessionToken: string;
	sessionScope: 'full' | 'pending_vault_unlock';
	username?: string;
	email?: string;
	authMethod?: string;
}

export interface PendingFederatedAuthState {
	mode: 'setup' | 'unlock';
	source: 'passkey' | 'magic-link' | 'oauth';
	accountId: string;
	userPubkeyHex: string;
	sessionToken: string;
	secretKey?: string;
	publicKey?: string;
	x25519Pubkey?: string;
	username?: string;
	email?: string;
	provider?: 'google' | 'facebook' | 'x';
	vault?: FederatedMasterVault | null;
	keyslots?: FederatedKeyslotEnvelope[];
}

export type AppTab = 'feed' | 'users' | 'dashboard';

export interface DirectoryUser {
	userPubkeyHex: string;
	username: string;
	displayName: string;
	createdAtMs: number;
	updatedAtMs: number;
}

export interface PublicProfileField {
	key: string;
	value: string;
	updatedAt: string;
}

export type ProfileFieldKey = 'username' | 'realName' | 'dateOfBirth' | 'pronouns';

export interface UserIdentity {
	userPubkey: string;
	x25519Pubkey: string;
	transportPeerId: string;
}

export interface GeneratedKeypair {
	secretKey: string;
	publicKey: string;
	x25519Pubkey: string;
}

export interface RecoveryPayload {
	publicKey: string;
	recoveryKey: string;
	secretKey: string;
}

export type RelayBootstrapSource = 'http' | 'iroh-env' | 'iroh-manual' | 'none';

export interface ManualRelayOverride {
	endpointId: string;
	relayUrls: string[];
	rootPubkey: string;
}

export interface RelayAccountsCapabilities {
	enabled: boolean;
	rpId?: string;
	authMethods: string[];
	vaultUnlockMethods: string[];
	prfEvalSaltB64?: string;
}

export interface RelayStatusInfo {
	connected: boolean;
	source: RelayBootstrapSource;
	httpAvailable: boolean;
	baseUrl: string;
	endpointId: string;
	dialPeerAddress: string;
	relayUrls: string[];
	rootPubkey: string;
	alpns: string[];
	localOnly: boolean;
	devWriteEnabled: boolean;
	genesisMode: boolean;
	admissionPolicy: string;
	accounts?: RelayAccountsCapabilities;
	error?: string;
}

export interface ProfileField {
	key: ProfileFieldKey;
	label: string;
	value: string;
	visibility: FieldVisibility;
	required: boolean;
	updatedAt: string;
}

export interface QuestionOption {
	id: string;
	text: string;
	leafHex: string;
}

export interface QuestionItem {
	cid: string;
	text: string;
	options: QuestionOption[];
	multiple?: boolean;
	ownerType: 'genesis' | 'community';
	authorPubkeyHex: string;
	authorHandle: string;
	scope: 'pub' | 'prv' | 'group';
	defaultPublic: boolean;
	communityCounts: Record<string, number>;
}

export interface AnsweredQuestionRecord {
	questionCid: string;
	questionText: string;
	ownerType: 'genesis' | 'community';
	selectedOptionId: string;
	selectedOptionText: string;
	selectedLeafHex: string;
	visibility: FieldVisibility;
	answeredAt: string;
}

export interface OnboardingDemoQuestion {
	text: string;
	options: QuestionOption[];
	multiple: boolean;
	baselineCounts: Record<string, number>;
	totalBaselineResponses: number;
	sponsoredRewardTokens?: number;
	referenceUrl?: string;
	referenceSummary?: string;
}

export interface VouchInspection {
	validFormat: boolean;
	format: 'token' | 'json' | 'invalid';
	tokenOrJson: string;
	subjectPubkey?: string;
	voucherPubkey?: string;
	expiresAtMs?: number | null;
	isValid?: boolean;
	isExpired?: boolean;
	role?: string;
	rootPubkey?: string;
	error?: string;
}

export type ThemeId =
	| 'commons'
	| 'forest'
	| 'araliya'
	| 'obsidian'
	| 'solaris'
	| 'monolith'
	| 'friendly';

export type ThemeDecoration = 'paper' | 'grid' | 'editorial' | 'aura' | 'minimal';

export interface ThemeSwatches {
	bg: string;
	card: string;
	primary: string;
	accent: string;
	fg: string;
}

export interface ThemeFonts {
	body: string;
	display: string;
	serif: string;
	mono: string;
	preview: string;
}

export interface ThemeConfig {
	id: ThemeId;
	name: string;
	description: string;
	colorScheme: 'dark' | 'light';
	fonts: ThemeFonts;
	decoration: ThemeDecoration;
	swatches: ThemeSwatches;
	cssVars: Record<string, string>;
}

// ============================================================================
// Channels & Campaigns
// ============================================================================

export type ChannelStatus = 'active' | 'archived';
export type CampaignStatus = 'draft' | 'active' | 'closed';

export interface ChannelItem {
	slug: string;
	domain: string;
	title: string;
	description: string;
	introMarkdown: string;
	ownerPubkey: string;
	uiHint: string | null;
	status: ChannelStatus;
	createdAtMs: number;
	updatedAtMs: number;
}

export interface CampaignStep {
	position: number;
	questionCid: string;
	required: boolean;
	prerequisiteCids: string[];
	unlockConditionJson: string | null;
}

export interface CampaignSummary {
	id: string;
	slug: string;
	title: string;
	description: string;
	introMarkdown: string;
	status: CampaignStatus;
	authorPubkey: string;
	steps: CampaignStep[];
	createdAtMs: number;
	updatedAtMs: number;
}

export interface CampaignFlow {
	campaign: CampaignSummary;
	questions: QuestionItem[];
}

export interface ChannelQuestionResult {
	questionCid: string;
	totalResponses: number;
	counts: Record<string, number>;
}

export type CampaignVisibility = 'public' | 'private';

export interface CampaignScoringScale {
	min: number;
	max: number;
	centristThreshold: number;
}

export interface CampaignAxisConfig {
	id: string;
	label: string;
	negativeLabel: string;
	positiveLabel: string;
}

export interface CampaignQuadrantConfig {
	id: string;
	xSign: '+' | '-' | '0';
	ySign: '+' | '-' | '0';
	title: string;
	summary: string;
}

export interface CampaignQuestionWeightEntry {
	questionId: string;
	weights: Record<string, number>;
}

export interface CampaignScoringConfig {
	scale: CampaignScoringScale;
	answerValues: Record<string, number>;
	answerLeafValues: Record<string, number>;
	axes: CampaignAxisConfig[];
	grid?: { xAxis: string; yAxis: string };
	quadrants: CampaignQuadrantConfig[];
	questionWeights: Record<string, CampaignQuestionWeightEntry>;
}

export interface CampaignPublicConfig {
	schemaVersion: number;
	channelSlug: string;
	campaignSlug: string;
	defaultVisibility: CampaignVisibility;
	allowVisibilityToggle: boolean;
	resultMarkdown: string | null;
	scoring: CampaignScoringConfig | null;
}

export interface PrivateCampaignAnswerEntry {
	selected: string[];
	visibility: CampaignVisibility;
	updatedAtMs: number;
}

export interface PrivateCampaignState {
	schemaVersion: 1;
	defaultVisibility: CampaignVisibility;
	answers: Record<string, PrivateCampaignAnswerEntry>;
	updatedAtMs: number;
}
