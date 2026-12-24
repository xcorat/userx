<script lang="ts">
	import { onMount } from 'svelte';
	import { Check, Globe, Lock } from 'lucide-svelte';
	import { getIntroContext } from '../../intro-context.svelte';
	import ExplainerFrame from '../ExplainerFrame.svelte';

	const intro = getIntroContext();
	let subIndex = $state(0);

	onMount(() => {
		intro.markExplainerVisited('value');
	});
</script>

<ExplainerFrame slideCount={3} bind:subIndex corporate={subIndex === 0}>
	{#if subIndex === 0}
		<!-- 4c.1: Plain Ad-Based Model (White-Red-Blue Corporate Theme) -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-semibold tracking-[0.22em] text-[#dc2626] uppercase">
					Choice-Centered Value · 1 / 3
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-[#0f2347]">
					Plain ads profit from your attention.
				</h2>
			</div>

			<div class="mx-auto w-full max-w-[360px]">
				<svg
					viewBox="0 0 360 140"
					class="h-auto w-full overflow-visible"
					role="img"
					aria-label="Diagram of passive attention funneling into an opaque ad auction"
				>
					<circle cx="52" cy="70" r="24" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.8" />
					<text x="52" y="74" text-anchor="middle" fill="#0f2347" font-size="9.5" font-weight="600">You</text>

					<polygon points="105,36 178,56 178,84 105,104" fill="#eff6ff" stroke="#2563eb" stroke-width="1.6" />
					<text x="140" y="73" text-anchor="middle" fill="#dc2626" font-size="8.5" font-weight="600" font-family="JetBrains Mono, monospace">TRACKING</text>

					<line x1="78" y1="70" x2="103" y2="70" stroke="#2563eb" stroke-dasharray="3 3" stroke-width="1.6" />
					<line x1="180" y1="70" x2="216" y2="70" stroke="#dc2626" stroke-dasharray="3 3" stroke-width="1.6" />

					<rect x="218" y="34" width="122" height="72" rx="14" fill="#ffffff" stroke="#dc2626" stroke-width="1.8" />
					<text x="279" y="64" text-anchor="middle" fill="#0f2347" font-size="10" font-weight="600">Ad Auction</text>
					<text x="279" y="82" text-anchor="middle" fill="#dc2626" font-size="8.5" font-weight="600">Platform keeps $$</text>
				</svg>
			</div>

			<ul class="space-y-3 rounded-2xl border border-[#2563eb]/25 bg-[#eff6ff]/70 p-5">
				<li class="flex items-start gap-3 text-sm leading-relaxed text-[#0f2347]">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#dc2626]"></span>
					<span>Platforms track clicks, pauses, and behavior silently in the background.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-[#0f2347]">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#2563eb]"></span>
					<span>Feeds optimize for outrage and endless scroll time instead of what matters to you.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-[#0f2347]">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#dc2626]"></span>
					<span>Advertisers pay the platform — you get distraction, not value.</span>
				</li>
			</ul>

			<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
				<a
					href="/intro/tools"
					class="cursor-pointer rounded-full border border-[#1d4ed8]/25 bg-white px-4 py-2.5 text-xs font-medium text-[#1d4ed8] transition hover:bg-[#eff6ff]"
				>
					← Back to Tools
				</a>
				<button
					type="button"
					onclick={() => (subIndex = 1)}
					class="cursor-pointer rounded-full bg-[#1d4ed8] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1e40af] sm:text-sm"
				>
					Next: Question–Answer Model →
				</button>
			</div>
		</div>
	{:else if subIndex === 1}
		<!-- 4c.2: The Question-Answer Model -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-medium tracking-[0.22em] text-primary uppercase">
					Choice-Centered Value · 2 / 3
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-foreground">
					Replace passive ads with deliberate choices.
				</h2>
			</div>

			<div class="mx-auto w-full max-w-md space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
				<div class="flex items-center justify-between gap-2 text-xs">
					<span class="rounded-full bg-accent/15 px-2.5 py-0.5 font-mono font-semibold text-accent">
						Sponsored Question
					</span>
					<div class="flex items-center gap-1.5">
						<span class="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/10 px-2 py-0.5 text-xs text-primary">
							<Lock class="h-2.5 w-2.5" />
							Private
						</span>
						<span class="inline-flex items-center gap-1 rounded-full border border-info/30 bg-info/10 px-2 py-0.5 text-xs text-info">
							<Globe class="h-2.5 w-2.5" />
							Public
						</span>
					</div>
				</div>
				<p class="font-heading text-sm font-semibold text-foreground">
					Should community infrastructure grants prioritize open relay operators?
				</p>
				<div class="grid grid-cols-2 gap-2 text-xs">
					<div class="flex items-center justify-between rounded-xl border border-primary bg-primary/15 px-3 py-2 font-medium text-foreground">
						<span>Agree</span>
						<Check class="h-3.5 w-3.5 text-primary" />
					</div>
					<div class="rounded-xl border border-border bg-background px-3 py-2 text-muted-foreground">
						Disagree
					</div>
				</div>
			</div>

			<ul class="space-y-3 rounded-2xl border border-border bg-card/95 p-5">
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"></span>
					<span>Instead of hidden surveillance, interaction happens through explicit <strong class="text-primary">Public</strong> and <strong class="text-accent">Sponsored</strong> questions.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-info"></span>
					<span>You choose what to answer, with clear context and transparent sponsorship.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent"></span>
					<span>You decide per answer what stays encrypted privately and what is shared publicly.</span>
				</li>
			</ul>

			<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
				<button
					type="button"
					onclick={() => (subIndex = 0)}
					class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
				>
					← Back
				</button>
				<button
					type="button"
					onclick={() => (subIndex = 2)}
					class="cursor-pointer rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
				>
					Next: Value Creation →
				</button>
			</div>
		</div>
	{:else}
		<!-- 4c.3: Democratic Value Creation -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-medium tracking-[0.22em] text-accent uppercase">
					Choice-Centered Value · 3 / 3
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-foreground">
					Monetize your choices, not your attention.
				</h2>
			</div>

			<div class="mx-auto w-full max-w-[380px]">
				<svg
					viewBox="0 0 380 140"
					class="h-auto w-full overflow-visible"
					role="img"
					aria-label="Diagram showing your intentional choice generating direct rewards to you and funding a shared commons treasury"
				>
					<rect x="14" y="42" width="108" height="56" rx="14" fill="var(--secondary)" stroke="var(--primary)" stroke-width="1.6" />
					<text x="68" y="67" text-anchor="middle" fill="var(--foreground)" font-size="10" font-weight="600">Your Choice</text>
					<text x="68" y="83" text-anchor="middle" fill="var(--primary)" font-size="8.5">Intentional Answer</text>

					<path d="M124 70 H175 L218 40" fill="none" stroke="var(--accent)" stroke-width="2" />
					<path d="M124 70 H175 L218 100" fill="none" stroke="var(--info)" stroke-width="2" />

					<rect x="220" y="16" width="146" height="46" rx="12" fill="var(--card)" stroke="var(--accent)" stroke-width="1.6" />
					<text x="293" y="37" text-anchor="middle" fill="var(--accent)" font-size="10" font-weight="600">Direct Reward to You</text>
					<text x="293" y="51" text-anchor="middle" fill="var(--muted-foreground)" font-size="8">Earned for your input</text>

					<rect x="220" y="78" width="146" height="46" rx="12" fill="var(--card)" stroke="var(--info)" stroke-width="1.6" />
					<text x="293" y="99" text-anchor="middle" fill="var(--info)" font-size="10" font-weight="600">Commons Treasury</text>
					<text x="293" y="113" text-anchor="middle" fill="var(--muted-foreground)" font-size="8">Democratic infra &amp; dev</text>
				</svg>
			</div>

			<ul class="space-y-3 rounded-2xl border border-border bg-card/95 p-5">
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent"></span>
					<span>Answering sponsored questions rewards <strong class="text-accent">you</strong> directly for intentional input.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-info"></span>
					<span>Powered by an open market that no single corporation controls.</span>
				</li>
				<li class="flex items-start gap-3 text-sm leading-relaxed text-foreground">
					<span class="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary"></span>
					<span>A share flows back to democratically fund shared infrastructure and protocol development.</span>
				</li>
			</ul>

			<div class="flex flex-wrap items-center justify-between gap-2.5 pt-2">
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={() => (subIndex = 1)}
						class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						← Back
					</button>
					<a
						href="/intro/tools"
						class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						Back to Tools
					</a>
				</div>
				<button
					type="button"
					onclick={() => intro.handleSignup()}
					class="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
				>
					Join →
				</button>
			</div>
		</div>
	{/if}
</ExplainerFrame>
