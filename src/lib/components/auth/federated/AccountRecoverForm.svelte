<script lang="ts">
	import { recoverAccountWithToken } from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, RefreshCw } from 'lucide-svelte';

	interface Props {
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
		onBack: () => void;
	}

	let { isBusy, requireRelayBaseUrl, onBusyChange, onError, onBack }: Props = $props();

	let recoveryToken = $state('');
	let newRecoveryPassword = $state('');
	let confirmRecoveryPassword = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onError(null);
		const trimmedToken = recoveryToken.trim();
		if (!trimmedToken.startsWith('araliya-recovery:')) {
			onError('Paste a valid araliya-recovery:v1:... token.');
			return;
		}
		if (newRecoveryPassword.length < 8) {
			onError('New password must be at least 8 characters.');
			return;
		}
		if (newRecoveryPassword !== confirmRecoveryPassword) {
			onError('Passwords do not match.');
			return;
		}

		onBusyChange(true);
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
