<script lang="ts">
	import { copyToClipboard } from '$lib/utils';
	import { Copy, Eye, EyeOff, KeyRound } from 'lucide-svelte';

	interface Props {
		recoveryKey: string | null;
		tone?: 'federated' | 'p2p';
		label?: string;
		loading?: boolean;
		loadingText?: string;
		revealed?: boolean;
		copyLabel?: string;
		showKeyIcon?: boolean;
		onToggleReveal?: () => void | Promise<void>;
		onCopy?: () => void | Promise<void>;
	}

	let {
		recoveryKey,
		tone = 'p2p',
		label = 'Offline Recovery Key',
		loading = false,
		loadingText = 'Loading…',
		revealed = $bindable(false),
		copyLabel = 'Copy',
		showKeyIcon = false,
		onToggleReveal,
		onCopy
	}: Props = $props();

	let isFederated = $derived(tone === 'federated');

	async function handleToggle() {
		if (onToggleReveal) {
			await onToggleReveal();
		} else {
			revealed = !revealed;
		}
	}

	async function handleCopy() {
		if (onCopy) {
			await onCopy();
			return;
		}
		if (!recoveryKey) return;
		revealed = true;
		await copyToClipboard('recovery key', recoveryKey);
	}
</script>

<div
	class={`space-y-2 rounded-xl border p-3 ${
		isFederated
			? 'border-[#2f5394] bg-[#0a152b]'
			: 'border-[#2a624b] bg-[#0a1c15]'
	}`}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="flex items-center gap-1.5 text-xs font-semibold text-[#fde68a]/90">
			{#if showKeyIcon}
				<KeyRound class="h-3.5 w-3.5 text-[#fcd34d]" />
			{/if}
			{label}
		</span>
		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={handleToggle}
				disabled={loading}
				class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] hover:bg-white/10 disabled:opacity-50"
			>
				{#if revealed}
					<EyeOff class="h-3 w-3" />
					Hide
				{:else}
					<Eye class="h-3 w-3" />
					Reveal
				{/if}
			</button>
			<button
				type="button"
				onclick={handleCopy}
				disabled={loading || (!onCopy && !recoveryKey)}
				class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-300/40 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-[#fcd34d] hover:bg-amber-500/25 disabled:opacity-50"
			>
				<Copy class="h-3 w-3" />
				{copyLabel}
			</button>
		</div>
	</div>

	<code
		class="block break-all font-mono text-xs text-[#fcd34d]"
		title={revealed && recoveryKey ? recoveryKey : ''}
	>
		{#if loading}
			{loadingText}
		{:else if revealed && recoveryKey}
			{recoveryKey}
		{:else}
			••••••••••••••••••••••••••••••••••••••••
		{/if}
	</code>
</div>
