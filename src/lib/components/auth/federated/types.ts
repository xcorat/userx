export type FedMode = 'signup' | 'login';

export type FedView =
	| 'hub'
	| 'password'
	| 'passkey'
	| 'magic-link'
	| 'magic-link-sent'
	| 'vault-setup'
	| 'vault-pin-unlock'
	| 'recover';

export interface FederatedCapabilities {
	hasPasskey: boolean;
	hasOpaquePassword: boolean;
	hasMagicLink: boolean;
	hasGoogle: boolean;
	hasFacebook: boolean;
	hasX: boolean;
}
