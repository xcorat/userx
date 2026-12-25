<script lang="ts">
	import { requestMagicLink } from '$lib/services/accounts.service';
	import type { FedMode } from './types';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, Mail, RefreshCw } from 'lucide-svelte';

	interface Props {
		mode: FedMode;
		sent: boolean;
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
		onSentChange: (sent: boolean) => void;
		onBack: () => void;
	}

	let {
		mode,
		sent,
		isBusy,
		requireRelayBaseUrl,
		onBusyChange,
		onError,
		onSentChange,
		onBack
	}: Props = $props();

	let email = $state('');
	let magicLinkMessage = $state('');

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onError(null);
		const cleanedEmail = email.trim();
		if (!cleanedEmail || !cleanedEmail.includes('@')) {
			onError('Enter a valid email address.');
			return;
		}

		onBusyChange(true);
		try {
			const baseUrl = requireRelayBaseUrl();
			const res = await requestMagicLink(baseUrl, cleanedEmail, {
				purpose: mode === 'signup' ? 'signup' : 'login',
				clientRedirect: `${window.location.origin}/auth/callback`
			});
			magicLinkMessage =
				res.message ||
				'If an account matches that email, a sign-in link has been sent.';
			onSentChange(true);
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to request magic link';
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}
</script>

{#if sent}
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
				onclick={() => onSentChange(false)}
				class="flex-1 cursor-pointer rounded-xl border border-[#2f5394] bg-[#13264a] py-2.5 text-xs font-semibold text-[#dbeafe] hover:bg-[#193261]"
			>
				Resend / Change Email
			</button>
			<button
				type="button"
				onclick={onBack}
				class="flex-1 cursor-pointer rounded-xl border border-[#2f5394] py-2.5 text-xs text-[#93c5fd] hover:bg-[#13264a]"
			>
				All methods
			</button>
		</div>
	</div>
{:else}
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
{/if}
