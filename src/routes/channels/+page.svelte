<script lang="ts">
	import { onMount } from 'svelte';
	import ChannelList from '$lib/components/channels/ChannelList.svelte';
	import { araliyaService } from '$lib/services/araliya.service';
	import type { ChannelItem } from '$lib/types';

	let channels = $state<ChannelItem[]>([]);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	onMount(async () => {
		try {
			channels = await araliyaService.listChannels('active');
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	});
</script>

<div class="h-full overflow-y-auto">
	<main class="mx-auto max-w-3xl px-4 py-8">
		<div class="mb-6">
			<a href="/?tab=channels" class="text-xs font-medium text-muted-foreground hover:text-foreground">
				← Back to Feed
			</a>
			<h1 class="mt-2 text-2xl font-bold tracking-tight text-foreground">Channels</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				Independently routed sets of questions and ordered campaigns.
			</p>
		</div>

		{#if loading}
			<div class="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
				Loading channels...
			</div>
		{:else if errorMsg}
			<div class="rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
				{errorMsg}
			</div>
		{:else}
			<ChannelList {channels} />
		{/if}
	</main>
</div>
