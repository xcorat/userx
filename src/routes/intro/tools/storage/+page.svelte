<script lang="ts">
	import { onMount } from 'svelte';
	import { getIntroContext } from '../../intro-context.svelte';
	import ExplainerFrame from '../ExplainerFrame.svelte';

	const intro = getIntroContext();

	onMount(() => {
		intro.markExplainerVisited('storage');
	});
</script>

<ExplainerFrame slideCount={1}>
	<div class="space-y-5">
		<div class="space-y-2 text-center">
			<p class="font-mono text-xs font-medium tracking-[0.22em] text-info uppercase">
				Araliya net · Decentralized Storage
			</p>
			<h2 class="font-serif-hero text-[clamp(1.85rem,4.8vw,2.95rem)] leading-[1.12] font-semibold text-foreground">
				Decentralized Storage
			</h2>
		</div>

		<!-- Inline SVG: Local Encryption -> Iroh Relay Ring -> Peer Storage Nodes -->
		<div class="mx-auto w-full max-w-[380px]">
			<svg
				viewBox="0 0 380 155"
				class="h-auto w-full overflow-visible"
				role="img"
				aria-label="Diagram showing local encryption connected via public Iroh relays to resilient distributed storage nodes"
			>
				<line x1="88" y1="78" x2="185" y2="78" stroke="var(--accent)" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="4 4" />
				<line x1="195" y1="78" x2="292" y2="34" stroke="var(--primary)" stroke-opacity="0.65" stroke-width="1.8" />
				<line x1="195" y1="78" x2="310" y2="78" stroke="var(--info)" stroke-opacity="0.65" stroke-width="1.8" />
				<line x1="195" y1="78" x2="292" y2="122" stroke="var(--primary)" stroke-opacity="0.65" stroke-width="1.8" />

				<rect x="16" y="34" width="76" height="88" rx="14" fill="var(--card)" stroke="var(--accent)" stroke-opacity="0.75" stroke-width="1.6" />
				<g transform="translate(54, 70)">
					<rect x="-8" y="-3" width="16" height="12" rx="2.5" fill="var(--accent)" />
					<path d="M-4.5 -3 V-7.5 A4.5 4.5 0 0 1 4.5 -7.5 V-3" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" />
				</g>
				<text x="54" y="102" text-anchor="middle" fill="var(--accent)" font-size="8.5" font-family="JetBrains Mono, monospace">LOCAL KEY</text>
				<text x="54" y="113" text-anchor="middle" fill="var(--muted-foreground)" font-size="7.5">Encrypt/Decrypt</text>

				<circle cx="190" cy="78" r="34" fill="var(--secondary)" stroke="var(--info)" stroke-width="1.8" stroke-dasharray="5 4" />
				<circle cx="190" cy="78" r="21" fill="var(--card)" stroke="var(--primary)" stroke-opacity="0.7" stroke-width="1.4" />
				<text x="190" y="75" text-anchor="middle" fill="var(--foreground)" font-size="9" font-family="JetBrains Mono, monospace">iroh</text>
				<text x="190" y="87" text-anchor="middle" fill="var(--info)" font-size="8">relays</text>

				{#each [{ x: 300, y: 34, label: 'Peer A', stroke: 'var(--primary)' }, { x: 320, y: 78, label: 'Peer B', stroke: 'var(--info)' }, { x: 300, y: 122, label: 'Peer C', stroke: 'var(--primary)' }] as node (node.label)}
					<g transform={`translate(${node.x}, ${node.y})`}>
						<rect x="-24" y="-14" width="48" height="28" rx="10" fill="var(--card)" stroke={node.stroke} stroke-opacity="0.8" stroke-width="1.5" />
						<text x="0" y="3" text-anchor="middle" fill="var(--foreground)" font-size="9" font-family="JetBrains Mono, monospace">{node.label}</text>
					</g>
				{/each}
			</svg>
		</div>

		<ul class="space-y-3 rounded-2xl border border-border bg-card/95 p-5">
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"></span>
				<span>The data can be stored anywhere that is connected to internet, no need for servers</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-info"></span>
				<span>Public relays (iroh) are used to connect to storage relays,</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--illus-green)]"></span>
				<span>As relays are added, the network resilience increases,</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent"></span>
				<span>Data stored encrypted, decrypted only locally with your key</span>
			</li>
		</ul>

		<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
			<a
				href="/intro/tools"
				class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
			>
				← Back to Tools
			</a>
			<button
				type="button"
				onclick={() => intro.handleSignup()}
				class="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
			>
				Join →
			</button>
		</div>
	</div>
</ExplainerFrame>
