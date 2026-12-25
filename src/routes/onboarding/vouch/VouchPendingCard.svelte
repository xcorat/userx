<script lang="ts">
	import type { PendingVouchRequest, VouchInspection } from '$lib/types';
	import { formatTimeRemaining, truncateKey } from '$lib/utils';
	import VouchTokenForm from '$lib/components/vouch/VouchTokenForm.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Clock, RefreshCw } from 'lucide-svelte';

	interface Props {
		targetVoucherPk: string | null;
		isOpenPool?: boolean;
		activeRequest: PendingVouchRequest | null;
		voucherHandle: string | null;
		requestedHandle?: string | null;
		requestError: string | null;
		isCheckingRelay: boolean;
		nowMs: number;
		onCheckRelay: () => void;
		onChangeVoucher?: () => void;
		onApplyToken: (info: VouchInspection) => void | Promise<void>;
	}

	let {
		targetVoucherPk,
		isOpenPool = false,
		activeRequest,
		voucherHandle,
		requestedHandle = null,
		requestError,
		isCheckingRelay,
		nowMs,
		onCheckRelay,
		onChangeVoucher,
		onApplyToken
	}: Props = $props();

	let showTokenPaste = $state(false);
</script>

<div class="space-y-3.5 rounded-2xl border border-primary/35 bg-card/90 p-4">
	<div class="flex items-center justify-between gap-2">
		<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
			<Clock class="h-4 w-4 text-primary" />
			{#if isOpenPool && !targetVoucherPk}
				Posted to Open Requests
			{:else}
				{activeRequest ? 'Vouch Request Sent' : 'Vouch Request Not Confirmed'}
			{/if}
		</span>
		{#if activeRequest}
			<span class="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-primary">
				{formatTimeRemaining(activeRequest.expiresAtMs, nowMs)} left
			</span>
		{/if}
	</div>

	<p class="text-xs leading-relaxed text-muted-foreground">
		{#if isOpenPool && !targetVoucherPk}
			Your open vouch request{#if requestedHandle} for <span class="font-semibold text-foreground">@{requestedHandle}</span>{/if} is live in the community <span class="font-semibold text-foreground">Open Requests</span> pool. Any admitted member can approve you — finish setting up your profile while waiting (72h window).
		{:else}
			Your request{#if requestedHandle} for <span class="font-semibold text-foreground">@{requestedHandle}</span>{/if} was sent to
			<span class="font-semibold text-foreground">
				{voucherHandle ? `@${voucherHandle}` : targetVoucherPk ? truncateKey(targetVoucherPk) : 'a member'}
			</span>. You can finish setting up your profile and explore the commons while waiting — full access unlocks automatically once they approve (72h window).
		{/if}
	</p>

	{#if onChangeVoucher}
		<div>
			<button
				type="button"
				onclick={onChangeVoucher}
				class="cursor-pointer text-xs font-medium text-primary hover:underline"
			>
				{isOpenPool && !targetVoucherPk ? 'Ask a specific member instead' : 'Ask someone else'}
			</button>
		</div>
	{/if}

	{#if requestError}
		<p class="rounded-lg border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
			{requestError}
		</p>
	{/if}

	<div class="flex items-center gap-2">
		<Button
			type="button"
			variant="outline"
			size="sm"
			disabled={isCheckingRelay}
			onclick={onCheckRelay}
			class="h-8 flex-1 cursor-pointer text-xs"
		>
			<RefreshCw class={`mr-1.5 h-3.5 w-3.5 ${isCheckingRelay ? 'animate-spin' : ''}`} />
			{isCheckingRelay ? 'Checking…' : 'Check Approval Status'}
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="sm"
			onclick={() => (showTokenPaste = !showTokenPaste)}
			class="h-8 cursor-pointer text-xs text-muted-foreground"
		>
			{showTokenPaste ? 'Hide Token' : 'Paste Token'}
		</Button>
	</div>

	{#if showTokenPaste}
		<div class="border-t border-border/60 pt-3">
			<VouchTokenForm inputId="vouch-paste-invited" compact onApplied={onApplyToken} />
		</div>
	{/if}
</div>
