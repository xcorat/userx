<script lang="ts">
	import { onMount } from 'svelte';
	import { getIntroContext } from '../intro-context.svelte';
	import DigitalCommonsArt from './DigitalCommonsArt.svelte';

	const intro = getIntroContext();
	let ready = $state(false);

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
	aria-label="Digital Commons"
>
	<div class="flex w-full max-w-4xl flex-col items-center px-4 text-center">
		<div class="mb-5 w-full max-w-[320px] sm:mb-7 sm:max-w-[440px]">
			<DigitalCommonsArt />
		</div>

		<p class="intro-reveal delay-1 mb-3 text-xs font-medium tracking-[0.24em] text-primary uppercase sm:text-sm">
			Welcome to Araliya
		</p>
		<h1 class="intro-reveal delay-2 font-serif-hero text-[clamp(2.85rem,8vw,5.75rem)] leading-[1.04] font-semibold tracking-tight text-foreground">
			Digital Commons
		</h1>
		<p class="intro-reveal delay-3 mt-3 text-[clamp(1.35rem,3.4vw,2.35rem)] font-light tracking-wide text-accent sm:mt-4">
			Built for humans..!
		</p>

		<button
			type="button"
			onclick={() => intro.nextSlide()}
			class="intro-reveal delay-3 mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full border border-primary/35 bg-card/95 px-6 py-3 text-sm font-medium text-foreground shadow-sm transition hover:bg-secondary sm:mt-10"
		>
			<span>Continue Intro</span>
			<svg class="intro-chevron-bounce h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</button>

		<div class="intro-reveal delay-3 mt-3 flex items-center justify-center gap-2.5">
			<button
				type="button"
				onclick={() => intro.handleLogin()}
				class="cursor-pointer rounded-full border border-border bg-card/85 px-4 py-1.5 text-xs font-medium text-foreground transition hover:border-primary/50 hover:bg-secondary"
			>
				Login
			</button>
			<button
				type="button"
				onclick={() => intro.handleSignup()}
				class="cursor-pointer rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/20"
			>
				Signup
			</button>
		</div>
	</div>
</section>
