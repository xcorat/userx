<script lang="ts">
	import type { ChannelItem } from '$lib/types';

	let {
		channels,
		onOpenGeneralFeed,
		fromFeed = false
	}: {
		channels: ChannelItem[];
		onOpenGeneralFeed?: () => void;
		fromFeed?: boolean;
	} = $props();
</script>

<div class="grid gap-4 sm:grid-cols-2">
	{#if onOpenGeneralFeed}
		<button
			type="button"
			onclick={onOpenGeneralFeed}
			class="group flex cursor-pointer flex-col justify-between rounded-xl border border-primary/40 bg-primary/5 p-5 text-left shadow-sm transition hover:border-primary hover:shadow-md"
		>
			<div>
				<div class="flex items-start justify-between gap-2">
					<h2 class="text-base font-semibold text-foreground group-hover:text-primary">
						General Q&amp;A
					</h2>
					<span
						class="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-primary"
					>
						Built-in
					</span>
				</div>
				<p class="mt-1 font-mono text-xs text-muted-foreground">Default Feed</p>
				<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
					Public and private community questions in the main swipe feed.
				</p>
			</div>
			<div class="mt-4 flex items-center justify-between text-xs font-medium text-primary">
				<span>Open feed</span>
				<span aria-hidden="true">→</span>
			</div>
		</button>
	{/if}

	{#each channels as ch (ch.slug)}
		<a
			href={`/c/${encodeURIComponent(ch.slug)}${fromFeed ? '?from=feed' : ''}`}
			class="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/60 hover:shadow-md"
		>
			<div>
				<div class="flex items-start justify-between gap-2">
					<h2 class="text-base font-semibold text-foreground group-hover:text-primary">
						{ch.title}
					</h2>
					<span
						class="shrink-0 rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground"
					>
						{ch.uiHint && ch.uiHint !== 'generic' ? ch.uiHint : 'generic'}
					</span>
				</div>
				<p class="mt-1 font-mono text-xs text-muted-foreground">/c/{ch.slug}</p>
				{#if ch.description}
					<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
						{ch.description}
					</p>
				{/if}
			</div>
			<div class="mt-4 flex items-center justify-between text-xs font-medium text-primary">
				<span>Open channel</span>
				<span aria-hidden="true">→</span>
			</div>
		</a>
	{/each}
</div>

{#if channels.length === 0}
	<div class="mt-4 rounded-xl border border-dashed border-border bg-card/50 p-6 text-center">
		<p class="text-sm font-medium text-foreground">No additional channels published yet</p>
		<p class="mt-1 text-xs text-muted-foreground">
			Install a package with <code class="font-mono">scripts/install-campaign.sh</code> or start the relay with <code class="font-mono">--seed-channels-dir</code>.
		</p>
	</div>
{/if}
