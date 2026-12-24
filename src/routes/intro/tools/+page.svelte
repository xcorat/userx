<script lang="ts">
	import { onMount } from 'svelte';
	import { Check } from 'lucide-svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { getIntroContext, type ExplainerTopic } from '../intro-context.svelte';
	import GrowingGardenArt from './GrowingGardenArt.svelte';

	const TOOL_EXPLAINERS: ReadonlyArray<{
		topic: ExplainerTopic;
		href: string;
		title: string;
		subtitle: string;
		hoverBorderClass: string;
		accentTextClass: string;
	}> = [
		{
			topic: 'pki',
			href: '/intro/tools/pki',
			title: 'Explain PKI (Public Key Infrastructure)',
			subtitle: 'Keys, local signing & secret storage choice',
			hoverBorderClass: 'hover:border-primary',
			accentTextClass: 'text-primary'
		},
		{
			topic: 'storage',
			href: '/intro/tools/storage',
			title: 'Explain decentralized storage',
			subtitle: 'Araliya net & encrypted relays',
			hoverBorderClass: 'hover:border-info',
			accentTextClass: 'text-info'
		},
		{
			topic: 'value',
			href: '/intro/tools/value',
			title: 'Explain Choice-centered value creation',
			subtitle: 'Question–answer model vs. plain ads',
			hoverBorderClass: 'hover:border-accent',
			accentTextClass: 'text-accent'
		},
		{
			topic: 'human',
			href: '/intro/tools/human',
			title: 'Explain Human-centered network',
			subtitle: 'Human vouching, bot resistance & trust-based ejection',
			hoverBorderClass: 'hover:border-warning',
			accentTextClass: 'text-warning'
		}
	];

	const intro = getIntroContext();
	let ready = $state(false);

	let selectedCustodyMode = $derived<'browser-encrypted' | 'manual-no-store'>(
		sessionStore.custodyMode === 'manual-no-store' ? 'manual-no-store' : 'browser-encrypted'
	);
	let custodyChosenInIntro = $derived(sessionStore.custodyChosenInIntro);

	onMount(() => {
		const frame = requestAnimationFrame(() => {
			ready = true;
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<section
	class="intro-screen"
	class:is-active={ready}
	aria-label="Planting the Seeds and Tools"
>
	<div class="flex max-h-full w-full max-w-4xl flex-col items-center overflow-y-auto px-4 py-1 text-center">
		<div class="mb-2.5 w-full max-w-[200px] sm:mb-3.5 sm:max-w-[260px]">
			<GrowingGardenArt active={ready} />
		</div>

		<h2 class="intro-reveal delay-1 font-serif-hero text-[clamp(1.85rem,5vw,3.35rem)] leading-[1.08] font-semibold tracking-tight text-foreground">
			We are planting the seeds,
		</h2>
		<p class="intro-reveal delay-2 mt-1.5 font-serif-hero text-[clamp(1.2rem,3vw,1.95rem)] text-accent">
			Tools are here:
		</p>

		<!-- Explainer Topic Links -->
		<div class="intro-reveal delay-2 mt-4 w-full max-w-md space-y-2 text-left sm:mt-5 sm:space-y-2.5">
			{#each TOOL_EXPLAINERS as item (item.topic)}
				<a
					href={item.href}
					class={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-2.5 transition hover:bg-card ${item.hoverBorderClass}`}
				>
					<div class="min-w-0">
						<p class="text-sm font-semibold text-foreground">{item.title}</p>
						<p class="text-xs text-muted-foreground">{item.subtitle}</p>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						{#if item.topic === 'pki' && custodyChosenInIntro}
							<span class="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">
								{selectedCustodyMode === 'manual-no-store' ? 'Manual Key' : 'Browser Password'}
							</span>
						{/if}
						{#if intro.visitedExplainers[item.topic]}
							<Check class={`h-4 w-4 ${item.accentTextClass}`} />
						{:else}
							<span class={`text-sm ${item.accentTextClass}`}>→</span>
						{/if}
					</div>
				</a>
			{/each}
		</div>

		<button
			type="button"
			onclick={() => intro.handleSignup()}
			class="intro-reveal delay-3 mt-5 inline-flex w-full max-w-md cursor-pointer items-center justify-center gap-3 rounded-full bg-primary px-10 py-4 text-base font-semibold tracking-wide text-primary-foreground shadow-lg shadow-primary/25 transition hover:bg-primary/90 sm:mt-6 sm:py-[1.125rem] sm:text-lg"
		>
			<span>Join</span>
			<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
				<path d="M5 12h14M13 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</button>
	</div>
</section>
