<script lang="ts">
	import type { CampaignSummary, ChannelItem } from '$lib/types';
	import { renderSafeMarkdown } from '$lib/utils/markdown';

	let {
		channel,
		campaigns,
		onSelectCampaign
	}: {
		channel: ChannelItem;
		campaigns: CampaignSummary[];
		onSelectCampaign: (campaign: CampaignSummary) => void;
	} = $props();

	const introHtml = $derived(renderSafeMarkdown(channel.introMarkdown));
</script>

<div class="space-y-6">
	<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="font-mono text-xs text-muted-foreground">/c/{channel.slug}</span>
			<span class="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
				{channel.domain}
			</span>
		</div>

		{#if introHtml}
			<div class="mt-4">
				{@html introHtml}
			</div>
		{:else}
			<h1 class="mt-3 text-2xl font-bold tracking-tight text-foreground">{channel.title}</h1>
			{#if channel.description}
				<p class="mt-2 text-sm text-muted-foreground">{channel.description}</p>
			{/if}
		{/if}
	</div>

	<section class="space-y-3">
		<h2 class="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Campaigns</h2>
		{#if campaigns.length === 0}
			<div class="rounded-xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
				No active campaigns in this channel yet.
			</div>
		{:else}
			<div class="space-y-3">
				{#each campaigns as camp (camp.id)}
					<div class="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
						<div class="min-w-0">
							<h3 class="text-base font-semibold text-foreground">{camp.title}</h3>
							{#if camp.description}
								<p class="mt-1 text-sm text-muted-foreground">{camp.description}</p>
							{/if}
							<p class="mt-2 font-mono text-xs text-muted-foreground">
								{camp.steps.length} {camp.steps.length === 1 ? 'question' : 'questions'}
							</p>
						</div>
						<button
							type="button"
							onclick={() => onSelectCampaign(camp)}
							class="shrink-0 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
						>
							Start
						</button>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>
