<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { getIntroContext } from '../intro-context.svelte';
	import IntroAmbientSurface from '$lib/components/onboarding/IntroAmbientSurface.svelte';
	import ExtractiveSiloArt from './ExtractiveSiloArt.svelte';
	import { HorizontalDragController } from './horizontal-drag.svelte';

	const AUTO_SWIPE_DELAY_MS = 3600;
	const COMPLETE_SWIPE_MS = 280;

	const intro = getIntroContext();

	let ready = $state(false);
	let stageEl = $state<HTMLDivElement | null>(null);
	let stageWidth = $state(0);
	let autoSwipeActive = $state(false);
	let autoRunId = $state(0);

	let autoSwipeTimer: ReturnType<typeof setTimeout> | null = null;

	let peekPx = $derived(stageWidth >= 640 ? 64 : 44);

	function clearAutoSwipe() {
		if (autoSwipeTimer) {
			clearTimeout(autoSwipeTimer);
			autoSwipeTimer = null;
		}
		autoSwipeActive = false;
	}

	function startAutoSwipe() {
		clearAutoSwipe();
		autoSwipeActive = true;
		autoRunId += 1;
		autoSwipeTimer = setTimeout(() => {
			autoSwipeTimer = null;
			autoSwipeActive = false;
			if (!drag.isDragging && !drag.isCompletingDrag) {
				intro.nextSlide();
			}
		}, AUTO_SWIPE_DELAY_MS);
	}

	const drag = new HorizontalDragController({
		getStageEl: () => stageEl,
		getStageWidth: () => stageWidth,
		getPeekPx: () => peekPx,
		isLocked: () => intro.isTransitioning,
		onInteractionStart: clearAutoSwipe,
		onProgressChange: (progress) => {
			intro.horizontalDragProgress = progress;
		},
		onNext: () => intro.nextSlide(),
		onPrev: () => intro.prevSlide(),
		onCompleteNavigation: () => {
			intro.suppressNextTransition();
			void goto('/intro/new', { keepFocus: true, noScroll: true });
		},
		completeDurationMs: COMPLETE_SWIPE_MS
	});

	let panelAnimated = $derived(!drag.isDragging);

	onMount(() => {
		const cameFromBefore = intro.previousSlide < 1;
		const frame = requestAnimationFrame(() => {
			ready = true;
			if (cameFromBefore) {
				startAutoSwipe();
			}
		});
		return () => {
			cancelAnimationFrame(frame);
			clearAutoSwipe();
			drag.destroy();
		};
	});
</script>

<div
	bind:this={stageEl}
	bind:clientWidth={stageWidth}
	class="horizontal-stage relative h-dvh w-full overflow-hidden"
	onpointerdown={(e) => drag.handlePointerDown(e)}
	onpointermove={(e) => drag.handlePointerMove(e)}
	onpointerup={(e) => drag.finishPointer(e, false)}
	onpointercancel={(e) => drag.finishPointer(e, true)}
	ontouchstart={(e) => e.stopPropagation()}
	ontouchend={(e) => e.stopPropagation()}
>
	<!-- Panel 1: Centralized, gated and extractive internet (WHITE-RED-BLUE) -->
	<div
		class="absolute inset-0 z-10"
		class:horizontal-panel-animated={panelAnimated}
		class:horizontal-panel-complete={drag.isCompletingDrag}
		style={drag.isDragging || drag.isCompletingDrag
			? `transform: translate3d(${-drag.dragProgress * Math.max(1, stageWidth)}px, 0, 0);`
			: 'transform: translate3d(0%, 0, 0);'}
	>
		<div class="bg-glow-corp pointer-events-none absolute inset-0 z-0"></div>
		<section
			class="intro-screen relative z-10"
			class:is-active={ready}
			aria-label="Centralized and Extractive Internet"
		>
			<div class="flex w-full max-w-4xl flex-col items-center px-4 pr-14 text-center sm:pr-24">
				<div class="mb-5 w-full max-w-[300px] sm:mb-7 sm:max-w-[400px]">
					<ExtractiveSiloArt />
				</div>

				<p class="intro-reveal delay-1 mb-3 text-xs font-semibold tracking-[0.24em] text-[#dc2626] uppercase sm:text-sm">
					The Internet Today
				</p>
				<h2 class="intro-reveal delay-2 font-serif-hero text-[clamp(2.1rem,6vw,4.5rem)] leading-[1.08] font-semibold tracking-tight text-[#0f2347]">
					From centralized, gated and extractive internet.
				</h2>
				<p class="intro-reveal delay-3 mt-3 max-w-2xl text-[clamp(1.1rem,2.7vw,1.75rem)] font-normal text-[#334e73] sm:mt-4">
					where companies own your data, and profit off of your attention,
				</p>

				<button
					type="button"
					onclick={() => intro.nextSlide()}
					class="intro-reveal delay-3 mt-8 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#1d4ed8] bg-[#1d4ed8] px-6 py-3 text-sm font-medium text-white shadow-md shadow-[#1d4ed8]/20 transition hover:bg-[#1e40af] sm:mt-10"
				>
					<span>Continue</span>
					<svg class="nudge-left h-4 w-4 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M15 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
					</svg>
				</button>

				<div class="intro-reveal delay-3 mt-3 flex items-center justify-center gap-3 text-xs">
					<button
						type="button"
						onclick={() => intro.handleLogin()}
						class="cursor-pointer font-medium text-[#334e73] underline-offset-4 transition hover:text-[#0f2347] hover:underline"
					>
						Login
					</button>
					<span aria-hidden="true" class="text-[#1d4ed8]/35">·</span>
					<button
						type="button"
						onclick={() => intro.handleSignup()}
						class="cursor-pointer font-medium text-[#1d4ed8] underline-offset-4 transition hover:text-[#1e40af] hover:underline"
					>
						Signup
					</button>
				</div>
			</div>
		</section>
	</div>

	<!-- Panel 2: Right-Edge Commons Peek Curtain & Drag Handle -->
	<div
		class="absolute inset-0 z-20 overflow-visible"
		class:horizontal-panel-animated={panelAnimated}
		class:horizontal-panel-complete={drag.isCompletingDrag}
		style={drag.isDragging || drag.isCompletingDrag
			? `transform: translate3d(${(1 - drag.dragProgress) * Math.max(1, stageWidth - peekPx)}px, 0, 0);`
			: 'transform: translate3d(calc(100% - var(--peek-w)), 0, 0);'}
	>
		<button
			type="button"
			onpointerdown={(e) => drag.handleHandlePointerDown(e)}
			onclick={(e) => drag.handleHandleClick(e)}
			aria-label="Swipe left to reveal Digital Public Commons"
			class="absolute top-1/2 -left-5 z-30 flex h-24 w-10 -translate-y-1/2 cursor-grab flex-col items-center justify-center gap-1.5 rounded-2xl border border-primary/45 bg-card/95 text-primary shadow-lg backdrop-blur-sm transition-[background-color,border-color,opacity] duration-200 hover:border-primary hover:bg-secondary active:cursor-grabbing sm:-left-6 sm:h-28 sm:w-12"
			class:pointer-events-none={drag.isCompletingDrag}
			style={`opacity: ${Math.max(0, 1 - drag.dragProgress * 2.4)};`}
		>
			<svg
				class="nudge-left h-4 w-4 text-primary"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				aria-hidden="true"
			>
				<path d="M15 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
			<span class="flex items-center gap-1" aria-hidden="true">
				<span class="h-5 w-0.5 rounded-full bg-primary/55"></span>
				<span class="h-5 w-0.5 rounded-full bg-primary/55"></span>
			</span>
			<span class="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true"></span>
		</button>

		<div
			class={`relative h-full w-full overflow-hidden bg-background text-foreground transition-[border-radius,box-shadow] duration-300 ${
				drag.isCompletingDrag
					? 'rounded-none border-l-0 shadow-none'
					: 'rounded-l-3xl border-l-2 border-primary/40 shadow-[-14px_0_36px_rgba(15,35,71,0.14)]'
			}`}
		>
			<IntroAmbientSurface />

			{#if !drag.isCompletingDrag}
				<div
					aria-hidden="true"
					class="pointer-events-none absolute top-0 bottom-0 left-0 z-20 w-1 bg-primary/15"
				>
					{#if ready && autoSwipeActive && !drag.isDragging}
						{#key autoRunId}
							<div class="auto-swipe-fill h-full w-full bg-primary"></div>
						{/key}
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	.horizontal-stage {
		--peek-w: 44px;
		touch-action: none;
	}

	@media (min-width: 640px) {
		.horizontal-stage {
			--peek-w: 64px;
		}
	}

	.horizontal-panel-animated {
		transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
		will-change: transform;
	}

	.horizontal-panel-complete {
		transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
		will-change: transform;
	}

	.bg-glow-corp {
		background-color: #ffffff;
		background-image:
			radial-gradient(circle at 20% 20%, rgba(37, 99, 235, 0.09), transparent 46%),
			radial-gradient(circle at 82% 76%, rgba(220, 38, 38, 0.07), transparent 48%),
			linear-gradient(to right, rgba(29, 78, 216, 0.05) 1px, transparent 1px),
			linear-gradient(to bottom, rgba(29, 78, 216, 0.05) 1px, transparent 1px);
		background-size: 100% 100%, 100% 100%, 28px 28px, 28px 28px;
	}

	@keyframes autoSwipeFill {
		from {
			transform: scaleY(0);
		}
		to {
			transform: scaleY(1);
		}
	}

	.auto-swipe-fill {
		transform-origin: top center;
		animation: autoSwipeFill 3.6s linear forwards;
	}

	@keyframes nudgeLeft {
		0%,
		100% {
			transform: translateX(0);
		}
		50% {
			transform: translateX(-3px);
		}
	}

	.nudge-left {
		animation: nudgeLeft 1.6s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.horizontal-panel-animated,
		.horizontal-panel-complete {
			transition-duration: 0.2s;
		}
		.nudge-left {
			animation: none;
		}
	}
</style>
