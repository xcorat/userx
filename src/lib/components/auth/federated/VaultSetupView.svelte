<script lang="ts">
	import {
		completePendingSetupWithOpaquePin,
		completePendingSetupWithPasskeyPrf,
		setupOpaquePin
	} from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import { toast } from 'svelte-sonner';
	import { Eye, EyeOff, Fingerprint, RefreshCw, ShieldAlert } from 'lucide-svelte';

	interface Props {
		pending: PendingFederatedAuthState;
		hasPasskey: boolean;
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
	}

	let { pending, hasPasskey, isBusy, requireRelayBaseUrl, onBusyChange, onError }: Props = $props();

	let vaultPin = $state('');
	let confirmVaultPin = $state('');
	let showPin = $state(false);

	async function handleVaultPinSetup(event: SubmitEvent) {
		event.preventDefault();
		onError(null);
		if (vaultPin.length < 6) {
			onError('Vault PIN must be at least 6 characters.');
			return;
		}
		if (vaultPin !== confirmVaultPin) {
			onError('Vault PINs do not match.');
			return;
		}

		onBusyChange(true);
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
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}

	async function handlePendingPasskeySetup() {
		onError(null);
		onBusyChange(true);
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
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}
</script>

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

	{#if pending.source !== 'passkey' && hasPasskey}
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
