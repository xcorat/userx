<script lang="ts">
	import { sessionStore } from '$lib/stores/session.svelte';
	import RelayOverridePanel from '$lib/components/relay/RelayOverridePanel.svelte';
	import { AlertTriangle, ArrowLeft, RefreshCw, Settings } from 'lucide-svelte';

	interface Props {
		stepLabel?: string;
		onBack?: () => void;
	}

	let { stepLabel, onBack }: Props = $props();

	let showRelayConfig = $state(false);
	let relay = $derived(sessionStore.relayStatus);
</script>

<header class="shrink-0 space-y-2 pt-1">
	<div class="flex items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			{#if onBack}
				<button
					type="button"
					onclick={onBack}
					class="inline-flex cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeft class="h-3.5 w-3.5" />
					Back
				</button>
			{/if}

			{#if stepLabel}
				<span class="rounded-full border border-border/80 bg-secondary/60 px-2 py-0.5 font-mono text-xs text-muted-foreground">
					{stepLabel}
				</span>
			{/if}
		</div>

		<div class="flex items-center gap-1.5">
			<button
				type="button"
				onclick={() => sessionStore.refreshRelayStatus()}
				class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card/85 px-2.5 py-1 font-mono text-xs transition-colors hover:border-primary/40"
			>
				<span
					class={`h-2 w-2 rounded-full ${
						relay?.connected ? 'bg-primary' : 'bg-destructive'
					}`}
				></span>
				{relay?.connected
					? relay.httpAvailable
						? 'Relay Connected'
						: 'Iroh Connected'
					: 'Relay Offline'}
				<RefreshCw
					class={`h-3 w-3 text-muted-foreground ${
						sessionStore.isConnectingRelay ? 'animate-spin' : ''
					}`}
				/>
			</button>

			<button
				type="button"
				onclick={() => (showRelayConfig = !showRelayConfig)}
				aria-label="Configure Relay Endpoint"
				title="Configure Relay Endpoint"
				class={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card/85 transition-colors ${
					showRelayConfig
						? 'border-primary/60 text-primary'
						: 'text-muted-foreground hover:text-foreground'
				}`}
			>
				<Settings class="h-3.5 w-3.5" />
			</button>
		</div>
	</div>

	{#if relay?.connected && relay.localOnly}
		<div class="flex items-start gap-2 rounded-lg border border-warning/35 bg-warning/10 px-2.5 py-2 text-xs text-warning">
			<AlertTriangle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
			<span>
				Relay is running with <span class="font-mono">--local-only</span>; browser WASM requires Iroh relay connectivity.
			</span>
		</div>
	{:else if !relay?.connected && relay?.error && showRelayConfig}
		<p class="text-xs text-destructive">{relay.error}</p>
	{/if}

	{#if showRelayConfig}
		<RelayOverridePanel
			tone="default"
			showActiveEndpoint
			showLabels
			onSaved={() => (showRelayConfig = false)}
			onReset={() => (showRelayConfig = false)}
		/>
	{/if}
</header>
