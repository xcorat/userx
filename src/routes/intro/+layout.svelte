<script lang="ts">
	import './intro.css';
	import { onDestroy, type Snippet } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { INTRO_LAST_SLIDE } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { setIntroContext } from './intro-context.svelte';
	import { introSlide } from './intro-transitions';
	import IntroAmbientSurface from '$lib/components/layout/IntroAmbientSurface.svelte';
	import AraliyaBrandHeader from '$lib/components/layout/AraliyaBrandHeader.svelte';
	import InviteBanner from '$lib/components/onboarding/InviteBanner.svelte';
	import IntroProgressNav from './IntroProgressNav.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	const intro = setIntroContext();
	let touchStartY = 0;

	onDestroy(() => {
		intro.destroy();
	});

	beforeNavigate(({ from, to }) => {
		intro.prepareNavigation(from?.url.pathname ?? null, to?.url.pathname ?? null);
	});

	afterNavigate(() => {
		intro.onAfterNavigate();
	});

	function handleWheel(event: WheelEvent) {
		if (
			intro.isExplainerRoute ||
			intro.isTransitioning ||
			intro.isWheelLocked ||
			intro.horizontalDragProgress > 0
		) {
			return;
		}

		const current = intro.currentSlide;

		if (current === 1) {
			if (event.deltaY > 25 || event.deltaX > 25) {
				intro.nextSlide();
			} else if (event.deltaY < -25) {
				intro.prevSlide();
			}
			return;
		}

		if (current === 2) {
			if (event.deltaY > 25) {
				if (!intro.tryStepForward(true)) intro.nextSlide();
			} else if (event.deltaY < -25) {
				if (!intro.tryStepBackward(true)) intro.prevSlide();
			} else if (event.deltaX < -25) {
				intro.prevSlide();
			}
			return;
		}

		if (Math.abs(event.deltaY) < 25) return;
		if (event.deltaY > 0) {
			intro.nextSlide();
		} else {
			intro.prevSlide();
		}
	}

	function handleTouchStart(event: TouchEvent) {
		if (intro.isExplainerRoute) return;
		if (event.touches.length === 1) {
			touchStartY = event.touches[0].clientY;
		}
	}

	function handleTouchEnd(event: TouchEvent) {
		if (
			intro.isExplainerRoute ||
			intro.isTransitioning ||
			intro.horizontalDragProgress > 0 ||
			event.changedTouches.length !== 1
		) {
			return;
		}

		const deltaY = touchStartY - event.changedTouches[0].clientY;
		if (Math.abs(deltaY) <= 45) return;

		if (intro.currentSlide === 2) {
			if (deltaY > 0) {
				if (!intro.tryStepForward()) intro.nextSlide();
			} else {
				if (!intro.tryStepBackward()) intro.prevSlide();
			}
			return;
		}

		if (deltaY > 0) {
			intro.nextSlide();
		} else {
			intro.prevSlide();
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (intro.isExplainerRoute) return;
		const target = event.target as HTMLElement | null;
		const tag = target?.tagName ?? '';
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
		if (event.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;

		const current = intro.currentSlide;

		if (event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ') {
			if (current === 2) {
				event.preventDefault();
				if (!intro.tryStepForward()) intro.nextSlide();
			} else if (current < INTRO_LAST_SLIDE) {
				event.preventDefault();
				intro.nextSlide();
			}
		} else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
			if (current === 2) {
				event.preventDefault();
				if (!intro.tryStepBackward()) intro.prevSlide();
			} else if (current > 0) {
				event.preventDefault();
				intro.prevSlide();
			}
		} else if (event.key === 'ArrowRight' && current === 1) {
			event.preventDefault();
			intro.nextSlide();
		} else if (event.key === 'ArrowRight' && current === 2) {
			event.preventDefault();
			if (!intro.tryStepForward()) intro.nextSlide();
		} else if (event.key === 'ArrowLeft' && current === 2) {
			event.preventDefault();
			if (!intro.tryStepBackward()) intro.prevSlide();
		}
	}
</script>

<svelte:window onkeydown={handleKeyDown} />

<div
	class="relative h-dvh w-full overflow-hidden bg-background text-foreground select-none transition-colors duration-700"
	onwheel={handleWheel}
	ontouchstart={handleTouchStart}
	ontouchend={handleTouchEnd}
>
	<IntroAmbientSurface fixed />

	{#if !intro.isExplainerRoute}
		<AraliyaBrandHeader
			extractive={intro.isExtractiveHeader}
			onBrandClick={() => intro.currentSlide > 0 && intro.goToSlide(0)}
			onUnlock={() => sessionStore.openUnlockScreen()}
			onFeed={() => sessionStore.setOnboardingStep('feed')}
			onSkip={() => intro.handleSignup()}
		/>

		<div class="pointer-events-none fixed top-16 right-0 left-0 z-30 flex justify-center px-4 sm:px-8">
			<InviteBanner
				showSkipButton
				extractive={intro.isExtractiveHeader}
				onSkip={() => intro.handleSignup()}
				class="max-w-2xl"
			/>
		</div>

		<IntroProgressNav
			currentSlide={intro.currentSlide}
			onSelect={(idx) => intro.goToSlide(idx)}
		/>
	{/if}

	<div class="relative z-10 h-dvh w-full overflow-hidden">
		{#key page.url.pathname}
			<div
				class="absolute inset-0 h-full w-full"
				in:introSlide={{ direction: intro.transitionDirection, kind: 'in' }}
				out:introSlide={{ direction: intro.transitionDirection, kind: 'out' }}
			>
				{@render children()}
			</div>
		{/key}
	</div>
</div>
