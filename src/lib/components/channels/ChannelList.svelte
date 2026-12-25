<script lang="ts">
	import type { ChannelItem } from '$lib/types';

	let { channels }: { channels: ChannelItem[] } = $props();
</script>

{#if channels.length === 0}
	<div class="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
		<p class="text-sm font-medium text-foreground">No channels available yet</p>
		<p class="mt-1 text-xs text-muted-foreground">
			Start the relay with <code class="font-mono">--seed-channels</code> to publish channels.
		</p>
	</div>
{:else}
	<div class="grid gap-4 sm:grid-cols-2">
		{#each channels as ch (ch.slug)}
			<a
				href={`/c/${encodeURIComponent(ch.slug)}`}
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
{/if}
