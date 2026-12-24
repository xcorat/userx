<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { getIntroContext, type ExplainerTopic } from '../intro-context.svelte';
	import IntroAmbientSurface from '$lib/components/onboarding/IntroAmbientSurface.svelte';

	interface Props {
		topic: ExplainerTopic;
		slideCount?: number;
		subIndex?: number;
		corporate?: boolean;
		children: Snippet;
	}

	let {
		topic,
		slideCount = 1,
		subIndex = $bindable(0),
		corporate = false,
		children
	}: Props = $props();

	const intro = getIntroContext();

	let touchStartX = 0;
	let touchStartY = 0;
	let scrollContainer = $state<HTMLDivElement | null>(null);

	$effect(() => {
		intro.markExplainerVisited(topic);
	});

	$effect(() => {
		void subIndex;
		if (scrollContainer) scrollContainer.scrollTop = 0;
	});

	function backToTools() {
		void goto('/intro/tools', { keepFocus: true, noScroll: true });
	}

	function nextSubSlide() {
		if (subIndex < slideCount - 1) {
			subIndex += 1;
		}
	}

	function prevSubSlide() {
		if (subIndex > 0) {
			subIndex -= 1;
		} else {
			backToTools();
		}
	}

	function handleKeyDown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		const tag = target?.tagName ?? '';
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

		if (event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			backToTools();
			return;
		}
		if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown') {
			if (subIndex < slideCount - 1) {
				event.preventDefault();
				event.stopPropagation();
				nextSubSlide();
			}
		} else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
			event.preventDefault();
			event.stopPropagation();
			prevSubSlide();
		}
	}

	function handleTouchStart(event: TouchEvent) {
		event.stopPropagation();
		if (event.touches.length === 1) {
			touchStartX = event.touches[0].clientX;
			touchStartY = event.touches[0].clientY;
		}
	}

	function handleTouchEnd(event: TouchEvent) {
		event.stopPropagation();
		if (event.changedTouches.length !== 1) return;
		const dx = touchStartX - event.changedTouches[0].clientX;
		const dy = touchStartY - event.changedTouches[0].clientY;

		if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 45) {
			if (dx > 0) {
				nextSubSlide();
			} else {
				prevSubSlide();
			}
			return;
		}

		if (Math.abs(dy) > 55) {
			const el = scrollContainer;
			const atTop = !el || el.scrollTop <= 2;
			const atBottom = !el || el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
			if (dy > 0 && atBottom) {
				nextSubSlide();
			} else if (dy < 0 && atTop) {
				prevSubSlide();
			}
		}
	}
</script>

<svelte:window onkeydown={handleKeyDown} />

<div
	role="region"
	aria-label="Onboarding tool explainer"
	class={`fixed inset-0 z-40 flex flex-col backdrop-blur-md transition-colors duration-300 ${
		corporate ? 'bg-[#ffffff]/98 text-[#0f2347]' : 'bg-background/98 text-foreground'
	}`}
	onwheel={(e) => e.stopPropagation()}
	ontouchstart={handleTouchStart}
	ontouchend={handleTouchEnd}
>
	<!-- Ambient Background Layer -->
	{#if corporate}
		<div
			class="pointer-events-none fixed inset-0 z-0"
			style="background: radial-gradient(circle at 20% 20%, rgba(37, 99, 235, 0.08), transparent 46%), radial-gradient(circle at 80% 75%, rgba(220, 38, 38, 0.06), transparent 46%);"
		></div>
	{:else}
		<IntroAmbientSurface fixed />
	{/if}

	<!-- Top Navigation Bar -->
	<header
		class={`relative z-10 flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3.5 sm:px-8 ${
			corporate ? 'border-[#1d4ed8]/15' : 'border-border'
		}`}
	>
		<a
			href="/intro/tools"
			class={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
				corporate
					? 'border-[#1d4ed8]/25 bg-white text-[#1d4ed8] hover:bg-[#eff6ff]'
					: 'border-border bg-card text-foreground hover:border-primary hover:bg-secondary'
			}`}
		>
			<span>← Back to Tools</span>
		</a>

		{#if slideCount > 1}
			<div class="flex items-center gap-2" aria-label="Explainer slide progress">
				{#each Array.from({ length: slideCount }, (_, i) => i) as idx (idx)}
					<button
						type="button"
						onclick={() => {
							subIndex = idx;
						}}
						aria-label={`Slide ${idx + 1} of ${slideCount}`}
						aria-current={subIndex === idx ? 'step' : undefined}
						class={`cursor-pointer rounded-full transition-all duration-300 ${
							subIndex === idx
								? corporate
									? 'h-2 w-6 bg-[#dc2626]'
									: 'h-2 w-6 bg-primary'
								: corporate
									? 'h-2 w-2 bg-[#1d4ed8]/25 hover:bg-[#1d4ed8]/50'
									: 'h-2 w-2 bg-foreground/20 hover:bg-foreground/45'
						}`}
					></button>
				{/each}
			</div>
		{/if}

		<button
			type="button"
			onclick={() => intro.handleSignup()}
			class={`inline-flex cursor-pointer items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
				corporate
					? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
					: 'bg-primary text-primary-foreground hover:bg-primary/90'
			}`}
		>
			<span>Join →</span>
		</button>
	</header>

	<!-- Scrollable Slide Body -->
	<div
		bind:this={scrollContainer}
		class="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8"
	>
		<div class="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center">
			{@render children()}
		</div>
	</div>
</div>
