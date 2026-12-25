<script lang="ts">
	import { page } from '$app/state';
	import CampaignRunner from '$lib/components/channels/CampaignRunner.svelte';
	import ChannelIntro from '$lib/components/channels/ChannelIntro.svelte';
	import { araliyaService } from '$lib/services/araliya.service';
	import type { CampaignFlow, CampaignSummary, ChannelItem } from '$lib/types';

	const slug = $derived(page.params.slug ?? '');

	let channel = $state<ChannelItem | null>(null);
	let campaigns = $state<CampaignSummary[]>([]);
	let activeFlow = $state<CampaignFlow | null>(null);
	let loading = $state(true);
	let errorMsg = $state<string | null>(null);

	async function loadChannel(targetSlug: string) {
		if (!targetSlug) return;
		loading = true;
		errorMsg = null;
		activeFlow = null;
		try {
			const [ch, list] = await Promise.all([
				araliyaService.getChannel(targetSlug),
				araliyaService.listChannelCampaigns(targetSlug, 'active')
			]);
			if (!ch) {
				channel = null;
				errorMsg = `Channel '${targetSlug}' not found.`;
				return;
			}
			channel = ch;
			campaigns = list;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	}

	async function startCampaign(campaign: CampaignSummary) {
		if (!channel) return;
		loading = true;
		errorMsg = null;
		try {
			const flow = await araliyaService.getCampaignFlow(channel.slug, campaign.slug);
			if (!flow) {
				errorMsg = `Campaign '${campaign.slug}' not found.`;
				return;
			}
			activeFlow = flow;
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void loadChannel(slug);
	});
</script>

<main class="mx-auto max-w-3xl px-4 py-8">
	<div class="mb-4">
		<a href="/channels" class="text-xs font-medium text-muted-foreground hover:text-foreground">
			← All channels
		</a>
	</div>

	{#if loading}
		<div class="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
			Loading channel...
		</div>
	{:else if errorMsg}
		<div class="rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-sm text-destructive">
			{errorMsg}
		</div>
	{:else if channel && activeFlow}
		<CampaignRunner
			channelSlug={channel.slug}
			flow={activeFlow}
			onBack={() => (activeFlow = null)}
		/>
	{:else if channel}
		<!-- Dispatch point: custom UI components can switch on channel.uiHint here. -->
		<ChannelIntro
			{channel}
			{campaigns}
			onSelectCampaign={startCampaign}
		/>
	{/if}
</main>
