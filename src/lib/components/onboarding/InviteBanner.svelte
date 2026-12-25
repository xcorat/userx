<script lang="ts">
	import { goto } from '$app/navigation';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { truncateKey } from '$lib/utils';
	import { ArrowRight, UserPlus } from 'lucide-svelte';

	interface Props {
		showSkipButton?: boolean;
		extractive?: boolean;
		onSkip?: () => void;
		class?: string;
	}

	let {
		showSkipButton = false,
		extractive = false,
		onSkip,
		class: className = ''
	}: Props = $props();

	let shouldShow = $derived(!sessionStore.isLoggedIn && Boolean(sessionStore.pendingVoucherPubkey));

	let inviterLabel = $derived.by(() => {
		const rawHandle = (sessionStore.pendingVouchInviter ?? '').trim().replace(/^@+/, '');
		if (rawHandle && !/^u_[0-9a-f]{8,}$/i.test(rawHandle)) {
			return `@${rawHandle}`;
		}
		return truncateKey(sessionStore.pendingVoucherPubkey ?? '', 8, 6, 16);
	});

	function handleSkip() {
		if (onSkip) {
			onSkip();
			return;
		}
		goto('/signup');
	}
</script>

{#if shouldShow}
	<div
		class={`pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs shadow-sm backdrop-blur-md transition-colors ${
			extractive
				? 'border-[#2563eb]/35 bg-white/92 text-[#0f2347]'
				: 'border-primary/35 bg-card/90 text-foreground'
		} ${className}`}
	>
		<div class="flex min-w-0 items-center gap-2">
			<span
				class={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
					extractive ? 'bg-[#2563eb]/12 text-[#1d4ed8]' : 'bg-primary/15 text-primary'
				}`}
			>
				<UserPlus class="h-3.5 w-3.5" />
			</span>
			<p class="min-w-0 truncate">
				Invited by <span class={extractive ? 'font-semibold text-[#1d4ed8]' : 'font-semibold text-primary'}>{inviterLabel}</span>
				<span class={extractive ? 'text-[#334e73]' : 'text-muted-foreground'}>
					{' '}— your vouch request will go straight to them.
				</span>
			</p>
		</div>

		{#if showSkipButton}
			<button
				type="button"
				onclick={handleSkip}
				class={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
					extractive
						? 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
						: 'bg-primary text-primary-foreground hover:opacity-90'
				}`}
			>
				Skip intro &amp; join
				<ArrowRight class="h-3 w-3" />
			</button>
		{/if}
	</div>
{/if}
