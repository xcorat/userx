<script lang="ts">
	import { loginWithPasskey, unlockWithOpaquePin } from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import { toast } from 'svelte-sonner';
	import { Eye, EyeOff, Fingerprint, RefreshCw, RotateCcw, ShieldAlert } from 'lucide-svelte';

	interface Props {
		pending: PendingFederatedAuthState | null;
		hasPasskey: boolean;
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
		onSwitchToPasswordLogin: () => void;
		onRecover: () => void;
	}

	let {
		pending,
		hasPasskey,
		isBusy,
		requireRelayBaseUrl,
		onBusyChange,
		onError,
		onSwitchToPasswordLogin,
		onRecover
	}: Props = $props();

	let vaultPin = $state('');
	let showPin = $state(false);

	let hasPinSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'opaque_pin') ?? false
	);
	let hasPrfSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'passkey_prf') ?? false
	);
	let hasPasswordSlot = $derived(
		pending?.keyslots?.some((k) => k.slot_type === 'opaque_password') ?? false
	);

	async function handleVaultPinUnlock(event: SubmitEvent) {
		event.preventDefault();
		if (!pending) return;
		onError(null);
		if (!vaultPin.trim()) {
			onError('Enter your Vault PIN.');
			return;
		}

		onBusyChange(true);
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
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}

	async function handleUnlockWithPasskey() {
		onError(null);
		onBusyChange(true);
		try {
			const baseUrl = requireRelayBaseUrl();
			const res = await loginWithPasskey(baseUrl, pending?.username);
			if (res.needsPinUnlock) {
				onError('Passkey PRF was not returned — enter your Vault PIN instead.');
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
				onclick={onSwitchToPasswordLogin}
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
			onclick={handleUnlockWithPasskey}
			class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#3b69b8] bg-[#13264a] py-3 text-xs font-semibold text-[#dbeafe] transition hover:bg-[#193261] disabled:opacity-50"
		>
			<Fingerprint class="h-4 w-4 text-[#93c5fd]" />
			<span>Unlock with Passkey</span>
		</button>
	{/if}

	<div class="flex items-center justify-between border-t border-[#244278] pt-3 text-xs">
		<button
			type="button"
			onclick={onRecover}
			class="inline-flex cursor-pointer items-center gap-1 text-[#93c5fd] hover:underline"
		>
			<RotateCcw class="h-3 w-3" />
			Forgot PIN? Recover with Recovery Key
		</button>
	</div>
</div>
