<script lang="ts">
	import { onMount } from 'svelte';
	import { getIntroContext } from '../../intro-context.svelte';
	import ExplainerFrame from '../ExplainerFrame.svelte';

	const intro = getIntroContext();

	onMount(() => {
		intro.markExplainerVisited('human');
	});
</script>

<ExplainerFrame slideCount={1}>
	<div class="space-y-5">
		<div class="space-y-2 text-center">
			<p class="font-mono text-xs font-medium tracking-[0.22em] text-warning uppercase">
				Web of Trust · Human-Centered Network
			</p>
			<h2 class="font-serif-hero text-[clamp(1.85rem,4.8vw,2.95rem)] leading-[1.12] font-semibold text-foreground">
				Human-centered network
			</h2>
		</div>

		<!-- Inline SVG: Vouched human cluster, bots blocked at barrier, low-trust node ejected -->
		<div class="mx-auto w-full max-w-[380px]">
			<svg
				viewBox="0 0 380 160"
				class="h-auto w-full overflow-visible"
				role="img"
				aria-label="Diagram showing vouched humans connected in a trusted cluster, bots blocked outside the trust boundary, and a low-trust violating node ejected outward"
			>
				<!-- Vouched Human Cluster Backdrop -->
				<rect
					x="14"
					y="18"
					width="196"
					height="124"
					rx="20"
					fill="var(--secondary)"
					fill-opacity="0.45"
					stroke="var(--primary)"
					stroke-opacity="0.55"
					stroke-width="1.5"
				/>
				<text
					x="112"
					y="35"
					text-anchor="middle"
					fill="var(--primary)"
					font-size="8.5"
					font-weight="600"
					font-family="JetBrains Mono, monospace"
				>
					VOUCHED HUMANS
				</text>

				<!-- Solid Vouch Edges -->
				<line x1="64" y1="68" x2="158" y2="68" stroke="var(--primary)" stroke-width="2" />
				<line x1="64" y1="68" x2="112" y2="112" stroke="var(--primary)" stroke-width="2" />
				<line x1="158" y1="68" x2="112" y2="112" stroke="var(--primary)" stroke-width="2" />

				<!-- Human Node 1 -->
				<g transform="translate(64, 68)">
					<circle r="18" fill="var(--card)" stroke="var(--primary)" stroke-width="1.8" />
					<circle cx="0" cy="-4" r="4.5" fill="var(--primary)" />
					<path d="M-7.5 8 C-7.5 1.5, 7.5 1.5, 7.5 8" fill="var(--primary)" />
				</g>

				<!-- Human Node 2 -->
				<g transform="translate(158, 68)">
					<circle r="18" fill="var(--card)" stroke="var(--primary)" stroke-width="1.8" />
					<circle cx="0" cy="-4" r="4.5" fill="var(--info)" />
					<path d="M-7.5 8 C-7.5 1.5, 7.5 1.5, 7.5 8" fill="var(--info)" />
				</g>

				<!-- Human Node 3 -->
				<g transform="translate(112, 112)">
					<circle r="18" fill="var(--card)" stroke="var(--primary)" stroke-width="1.8" />
					<circle cx="0" cy="-4" r="4.5" fill="var(--primary)" />
					<path d="M-7.5 8 C-7.5 1.5, 7.5 1.5, 7.5 8" fill="var(--primary)" />
				</g>

				<!-- Trust Barrier -->
				<line
					x1="228"
					y1="22"
					x2="228"
					y2="138"
					stroke="var(--primary)"
					stroke-opacity="0.55"
					stroke-width="2"
					stroke-dasharray="4 4"
				/>

				<!-- Upper Right: Bot Blocked -->
				<line x1="234" y1="50" x2="274" y2="50" stroke="var(--destructive)" stroke-width="1.6" stroke-dasharray="3 3" />
				<g transform="translate(248, 50)">
					<circle r="8" fill="var(--card)" stroke="var(--destructive)" stroke-width="1.5" />
					<line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke="var(--destructive)" stroke-width="1.8" stroke-linecap="round" />
					<line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke="var(--destructive)" stroke-width="1.8" stroke-linecap="round" />
				</g>
				<g transform="translate(302, 50)">
					<rect x="-15" y="-12" width="30" height="22" rx="6" fill="var(--card)" stroke="var(--muted-foreground)" stroke-width="1.6" />
					<line x1="0" y1="-12" x2="0" y2="-18" stroke="var(--muted-foreground)" stroke-width="1.6" stroke-linecap="round" />
					<circle cx="0" cy="-19" r="2" fill="var(--muted-foreground)" />
					<circle cx="-5.5" cy="-2" r="2" fill="var(--destructive)" />
					<circle cx="5.5" cy="-2" r="2" fill="var(--destructive)" />
					<line x1="-5" y1="5" x2="5" y2="5" stroke="var(--muted-foreground)" stroke-width="1.5" stroke-linecap="round" />
				</g>
				<text
					x="302"
					y="75"
					text-anchor="middle"
					fill="var(--destructive)"
					font-size="8.5"
					font-weight="600"
				>
					Bots kept out
				</text>

				<!-- Lower Right: Low Trust Node Ejected -->
				<line x1="210" y1="112" x2="274" y2="112" stroke="var(--warning)" stroke-width="1.6" stroke-dasharray="4 4" />
				<g transform="translate(302, 112)">
					<circle
						r="17"
						fill="var(--card)"
						stroke="var(--destructive)"
						stroke-width="1.6"
						stroke-dasharray="4 3"
					/>
					<text
						x="0"
						y="4"
						text-anchor="middle"
						fill="var(--destructive)"
						font-size="11"
						font-weight="700"
						font-family="JetBrains Mono, monospace"
					>
						!
					</text>
				</g>
				<!-- Outward Ejection Arrow -->
				<line x1="325" y1="112" x2="352" y2="112" stroke="var(--destructive)" stroke-width="1.8" stroke-linecap="round" />
				<polygon points="359,112 350,107 350,117" fill="var(--destructive)" />
				<text
					x="302"
					y="142"
					text-anchor="middle"
					fill="var(--warning)"
					font-size="8.5"
					font-weight="600"
				>
					Low trust → Ejected
				</text>
			</svg>
		</div>

		<ul class="space-y-3 rounded-2xl border border-border bg-card/95 p-5">
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"></span>
				<span>Human-to-human vouching keeps bots out — new participants join through real people rather than corporate IDs or CAPTCHAs.</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-info"></span>
				<span>Every vouch links real accountability across the web of trust, encouraging members to vouch only for genuine humans.</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-warning"></span>
				<span>
					Violating vouches or vouching for bad actors can lower trust values
					<span class="ml-1.5 inline-block rounded-full border border-warning/35 bg-warning/10 px-2 py-0.5 align-middle font-mono text-[11px] font-medium text-warning">
						Planned · to be implemented later
					</span>
				</span>
			</li>
			<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
				<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-destructive"></span>
				<span>As trust drops below network thresholds, peers naturally stop accepting or relaying traffic from untrusted nodes — making the network automatically eject bad actors without central moderators.</span>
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
