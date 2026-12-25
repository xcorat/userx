<script lang="ts">
	import { loginWithPasskey, registerWithPasskey } from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import type { FedMode, FedView } from './types';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, Fingerprint, RefreshCw } from 'lucide-svelte';

	interface Props {
		mode: FedMode;
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
		onPending: (state: PendingFederatedAuthState, nextView: FedView) => void;
		onBack: () => void;
	}

	let {
		mode,
		isBusy,
		requireRelayBaseUrl,
		onBusyChange,
		onError,
		onPending,
		onBack
	}: Props = $props();

	let passkeyUsername = $state('');
	let passkeyLabel = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onError(null);
		const cleanedUsername = passkeyUsername.trim().replace(/^@+/, '');
		const cleanedLabel = passkeyLabel.trim();

		onBusyChange(true);
		try {
			const baseUrl = requireRelayBaseUrl();
			if (mode === 'signup') {
				const res = await registerWithPasskey(baseUrl, {
					username: cleanedUsername || undefined,
					label: cleanedLabel || undefined
				});
				if (res.needsPinSetup) {
					onPending(
						{
							mode: 'setup',
							source: 'passkey',
							accountId: res.accountId,
							userPubkeyHex: res.userPubkeyHex,
							sessionToken: res.sessionToken,
							secretKey: res.secretKey,
							publicKey: res.publicKey,
							x25519Pubkey: res.x25519Pubkey,
							username: cleanedUsername || undefined
						},
						'vault-setup'
					);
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
					onPending(
						{
							mode: 'unlock',
							source: 'passkey',
							accountId: res.accountId,
							userPubkeyHex: res.userPubkeyHex,
							sessionToken: res.sessionToken,
							username: cleanedUsername || undefined,
							vault: res.vault ?? null,
							keyslots: res.keyslots ?? []
						},
						'vault-pin-unlock'
					);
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
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}
</script>

<form onsubmit={handleSubmit} class="space-y-4">
	<button
		type="button"
		onclick={onBack}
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
