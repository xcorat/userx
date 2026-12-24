<script lang="ts">
	import { onMount } from 'svelte';
	import { Check } from 'lucide-svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { getIntroContext } from '../intro-context.svelte';
	import GrowingGardenArt from './GrowingGardenArt.svelte';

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
			<a
				href="/intro/tools/pki"
				class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-2.5 transition hover:border-primary hover:bg-card"
			>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">
						Explain PKI (Public Key Infrastructure)
					</p>
					<p class="text-xs text-muted-foreground">
						Keys, local signing &amp; secret storage choice
					</p>
				</div>
				<div class="flex shrink-0 items-center gap-2">
					{#if custodyChosenInIntro}
						<span class="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">
							{selectedCustodyMode === 'manual-no-store' ? 'Manual Key' : 'Browser Password'}
						</span>
					{/if}
					{#if intro.visitedExplainers.pki}
						<Check class="h-4 w-4 text-primary" />
					{:else}
						<span class="text-sm text-primary">→</span>
					{/if}
				</div>
			</a>

			<a
				href="/intro/tools/storage"
				class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-2.5 transition hover:border-info hover:bg-card"
			>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">
						Explain decentralized storage
					</p>
					<p class="text-xs text-muted-foreground">
						Araliya net &amp; encrypted relays
					</p>
				</div>
				<div class="shrink-0">
					{#if intro.visitedExplainers.storage}
						<Check class="h-4 w-4 text-info" />
					{:else}
						<span class="text-sm text-info">→</span>
					{/if}
				</div>
			</a>

			<a
				href="/intro/tools/value"
				class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-2.5 transition hover:border-accent hover:bg-card"
			>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">
						Explain Choice-centered value creation
					</p>
					<p class="text-xs text-muted-foreground">
						Question–answer model vs. plain ads
					</p>
				</div>
				<div class="shrink-0">
					{#if intro.visitedExplainers.value}
						<Check class="h-4 w-4 text-accent" />
					{:else}
						<span class="text-sm text-accent">→</span>
					{/if}
				</div>
			</a>

			<a
				href="/intro/tools/human"
				class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border bg-card/90 px-4 py-2.5 transition hover:border-warning hover:bg-card"
			>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">
						Explain Human-centered network
					</p>
					<p class="text-xs text-muted-foreground">
						Human vouching, bot resistance &amp; trust-based ejection
					</p>
				</div>
				<div class="shrink-0">
					{#if intro.visitedExplainers.human}
						<Check class="h-4 w-4 text-warning" />
					{:else}
						<span class="text-sm text-warning">→</span>
					{/if}
				</div>
			</a>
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
