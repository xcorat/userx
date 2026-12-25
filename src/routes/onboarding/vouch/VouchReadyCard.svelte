<script lang="ts">
	import type { VouchCertInfo } from '$lib/types';
	import { copyToClipboard, truncateKey, truncateToken } from '$lib/utils';
	import { CheckCircle2, Copy, UserCheck } from 'lucide-svelte';

	interface Props {
		stagedToken: string | null;
		resolvedRelayVouch: VouchCertInfo | null;
		displayVoucherHandle: string | null;
		mismatchWarning: string | null;
		onClearToken: () => void;
	}

	let {
		stagedToken,
		resolvedRelayVouch,
		displayVoucherHandle,
		mismatchWarning,
		onClearToken
	}: Props = $props();
</script>

<div class="space-y-3 rounded-2xl border border-primary/40 bg-primary/10 p-4">
	<div class="flex items-start justify-between gap-2">
		<div class="flex items-center gap-2">
			<CheckCircle2 class="h-5 w-5 shrink-0 text-primary" />
			<span class="text-xs font-semibold text-foreground">Vouch Ready</span>
		</div>
		{#if stagedToken}
			<button
				type="button"
				onclick={onClearToken}
				class="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
			>
				Use different token
			</button>
		{/if}
	</div>

	{#if stagedToken}
		<div class="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/70 px-3 py-2 font-mono text-xs">
			<span class="truncate text-foreground">{truncateToken(stagedToken)}</span>
			<button
				type="button"
				onclick={() => copyToClipboard('vouch token', stagedToken)}
				aria-label="Copy vouch token"
				class="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
			>
				<Copy class="h-3.5 w-3.5" />
			</button>
		</div>
	{:else if resolvedRelayVouch}
		<div class="rounded-lg border border-border/70 bg-background/70 px-3 py-2 font-mono text-xs text-foreground">
			Recorded directly on relay by {truncateKey(resolvedRelayVouch.voucherPubkey)}
		</div>
	{/if}

	<p class="text-xs leading-relaxed text-foreground">
		<UserCheck class="mr-1 inline h-3.5 w-3.5 text-primary" />
		A valid vouch is ready{#if displayVoucherHandle} from
			<span class="font-semibold text-primary">@{displayVoucherHandle}</span>{/if}.
		Your handle above will be registered with this vouch.
	</p>

	{#if mismatchWarning}
		<p class="rounded-lg border border-warning/35 bg-warning/10 p-2 text-xs text-warning">
			{mismatchWarning}
		</p>
	{/if}
</div>
