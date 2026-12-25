<script lang="ts">
	import { loadManualRelayOverride } from '$lib/config/genesis.config';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { cn, truncateKey } from '$lib/utils';
	import { toast } from 'svelte-sonner';

	interface Props {
		tone?: 'default' | 'federated' | 'p2p';
		showActiveEndpoint?: boolean;
		showLabels?: boolean;
		class?: string;
		onSaved?: () => void;
		onReset?: () => void;
	}

	let {
		tone = 'default',
		showActiveEndpoint = false,
		showLabels = false,
		class: className = '',
		onSaved,
		onReset
	}: Props = $props();

	const initialOverride = loadManualRelayOverride();
	let relayEndpointInput = $state(initialOverride?.endpointId ?? '');
	let relayUrlsInput = $state(initialOverride?.relayUrls.join(', ') ?? '');
	let rootPubkeyInput = $state(initialOverride?.rootPubkey ?? '');

	let relay = $derived(sessionStore.relayStatus);

	const styles = $derived.by(() => {
		if (tone === 'federated') {
			return {
				container: 'border-[#2f5394] bg-[#0a152b] text-[#e8f0ff]',
				title: 'text-[#93c5fd]',
				meta: 'text-[#bfdbfe]/65',
				input:
					'border-[#2b4d8c] bg-[#0d1b36] text-[#e8f0ff] placeholder:text-[#93c5fd]/45 focus:border-[#60a5fa]',
				save: 'bg-[#2563eb] text-white hover:bg-[#3b82f6]',
				reset: 'border-[#2b4d8c] text-[#dbeafe] hover:bg-[#172e59]'
			};
		}
		if (tone === 'p2p') {
			return {
				container: 'border-[#2d6a51] bg-[#0a1c15] text-[#ecfdf5]',
				title: 'text-[#6ee7b7]',
				meta: 'text-[#a7f3d0]/70',
				input:
					'border-[#2c6b52] bg-[#0e261d] text-[#ecfdf5] placeholder:text-[#a7f3d0]/45 focus:border-[#34d399]',
				save: 'bg-[#10b981] text-[#052e16] hover:bg-[#34d399]',
				reset: 'border-[#2c6b52] text-[#d6f5e8] hover:bg-[#163a2c]'
			};
		}
		return {
			container: 'border-border bg-card/95 text-foreground backdrop-blur-md',
			title: 'text-primary',
			meta: 'text-muted-foreground',
			input:
				'border-input bg-background/70 text-foreground placeholder:text-muted-foreground/60 focus:border-primary',
			save: 'bg-primary text-primary-foreground hover:bg-primary/90',
			reset: 'border-border text-foreground/80 hover:bg-secondary/70'
		};
	});

	async function handleSaveRelayOverride(event: SubmitEvent) {
		event.preventDefault();
		const status = await sessionStore.setManualRelayOverride(
			relayEndpointInput,
			relayUrlsInput,
			rootPubkeyInput
		);
		if (status.connected) {
			toast.success(`Connected via Iroh (${truncateKey(status.endpointId, 10, 6)})`);
			onSaved?.();
		} else {
			toast.error(status.error ?? 'Failed to reach relay endpoint');
		}
	}

	async function handleResetRelayOverride() {
		relayEndpointInput = '';
		relayUrlsInput = '';
		rootPubkeyInput = '';
		const status = await sessionStore.clearManualRelayOverride();
		if (status.connected) {
			toast.success(
				status.httpAvailable
					? 'Connected via HTTP bootstrap'
					: 'Connected via default Iroh endpoint'
			);
			onReset?.();
		} else {
			toast.info(status.error ?? 'Cleared manual relay override');
		}
	}
</script>

<form
	onsubmit={handleSaveRelayOverride}
	class={cn('space-y-2.5 rounded-2xl border p-3.5 text-xs', styles.container, className)}
>
	<div class="flex items-center justify-between gap-2">
		<span class={cn('font-semibold', styles.title)}>Direct Iroh Relay Override</span>
		<span class={cn('font-mono text-xs', styles.meta)}>
			mode: {relay?.source ?? 'none'}
		</span>
	</div>

	{#if showActiveEndpoint && relay?.endpointId}
		<p class={cn('truncate font-mono text-xs', styles.meta)}>
			active: {truncateKey(relay.endpointId, 8, 6)}
		</p>
	{/if}

	<div class="space-y-1">
		{#if showLabels}
			<label for={`relay-endpoint-${tone}`} class={cn('block text-xs', styles.meta)}>
				EndpointId or versioned iroh1 address
			</label>
		{/if}
		<input
			id={`relay-endpoint-${tone}`}
			type="text"
			bind:value={relayEndpointInput}
			placeholder="EndpointId or iroh1: address"
			autocapitalize="none"
			autocomplete="off"
			class={cn(
				'w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none',
				styles.input
			)}
		/>
	</div>

	<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
		<div class="space-y-1">
			{#if showLabels}
				<label for={`relay-urls-${tone}`} class={cn('block text-xs', styles.meta)}>
					Iroh Relay URLs
				</label>
			{/if}
			<input
				id={`relay-urls-${tone}`}
				type="text"
				bind:value={relayUrlsInput}
				placeholder={showLabels ? 'https://...' : 'Relay URLs (optional)'}
				autocapitalize="none"
				autocomplete="off"
				class={cn(
					'w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none',
					styles.input
				)}
			/>
		</div>
		<div class="space-y-1">
			{#if showLabels}
				<label for={`relay-root-${tone}`} class={cn('block text-xs', styles.meta)}>
					Root Pubkey
				</label>
			{/if}
			<input
				id={`relay-root-${tone}`}
				type="text"
				bind:value={rootPubkeyInput}
				placeholder={showLabels ? 'hex or base64url' : 'Root Pubkey (optional)'}
				autocapitalize="none"
				autocomplete="off"
				class={cn(
					'w-full rounded-lg border px-3 py-2 font-mono text-xs focus:outline-none',
					styles.input
				)}
			/>
		</div>
	</div>

	<div class="flex gap-2 pt-0.5">
		<button
			type="submit"
			disabled={sessionStore.isConnectingRelay}
			class={cn(
				'flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50',
				styles.save
			)}
		>
			{sessionStore.isConnectingRelay ? 'Probing Iroh…' : 'Save & Connect'}
		</button>
		<button
			type="button"
			onclick={handleResetRelayOverride}
			disabled={sessionStore.isConnectingRelay}
			class={cn(
				'cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition',
				styles.reset
			)}
		>
			Reset
		</button>
	</div>
</form>
