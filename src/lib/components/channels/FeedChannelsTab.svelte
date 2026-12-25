<script lang="ts">
	import { onMount } from 'svelte';
	import ChannelList from '$lib/components/channels/ChannelList.svelte';
	import { araliyaService } from '$lib/services/araliya.service';
	import type { ChannelItem } from '$lib/types';
	import { RefreshCw } from 'lucide-svelte';

	let { onOpenGeneralFeed }: { onOpenGeneralFeed: () => void } = $props();

	let channels = $state<ChannelItem[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	async function loadChannels() {
		loading = true;
		errorMsg = null;
		try {
			channels = await araliyaService.listChannels('active');
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadChannels();
	});
</script>

<div class="h-full overflow-y-auto px-5 pt-3 pb-6 md:px-8">
	<div class="mb-4 flex items-center justify-between gap-2">
		<div>
			<h1 class="font-heading text-lg font-bold tracking-tight text-foreground">
				Channels &amp; Campaigns
			</h1>
			<p class="text-xs text-muted-foreground">
				Explore focused question sets and structured campaigns.
			</p>
		</div>
		<button
			type="button"
			onclick={loadChannels}
			aria-label="Refresh channels"
			class="cursor-pointer rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
		>
			<RefreshCw class={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
		</button>
	</div>

	{#if loading && channels.length === 0}
		<div class="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
			Loading channels...
		</div>
	{:else if errorMsg}
		<div class="rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
			{errorMsg}
		</div>
	{:else}
		<ChannelList {channels} {onOpenGeneralFeed} fromFeed={true} />
	{/if}
</div>
