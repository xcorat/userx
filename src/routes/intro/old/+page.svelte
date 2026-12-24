<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { getIntroContext } from '../intro-context.svelte';
	import IntroAmbientSurface from '../IntroAmbientSurface.svelte';
	import ExtractiveSiloArt from './ExtractiveSiloArt.svelte';

	const AUTO_SWIPE_DELAY_MS = 3600;
	const COMPLETE_SWIPE_MS = 280;
	const INTERACTIVE_SELECTOR =
		'button, a, input, textarea, select, label, [role="button"], [data-no-drag]';

	const intro = getIntroContext();

	let ready = $state(false);
	let stageEl = $state<HTMLDivElement | null>(null);
	let stageWidth = $state(0);
	let isDragging = $state(false);
	let isCompletingDrag = $state(false);
	let dragProgress = $state(0);
	let autoSwipeActive = $state(false);
	let autoRunId = $state(0);

	let autoSwipeTimer: ReturnType<typeof setTimeout> | null = null;
	let completeTimer: ReturnType<typeof setTimeout> | null = null;

	// Non-reactive pointer drag tracking
	let activePointerId: number | null = null;
	let dragStartX = 0;
	let dragStartY = 0;
	let dragStartTime = 0;
	let dragLastX = 0;
	let dragLastTime = 0;
	let dragPrevX = 0;
	let dragPrevTime = 0;
	let dragAxis: 'pending' | 'horizontal' | 'vertical' = 'pending';
	let dragFromHandle = false;

	let peekPx = $derived(stageWidth >= 640 ? 64 : 44);
	let panelAnimated = $derived(!isDragging);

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
			if (!isDragging && !isCompletingDrag) {
				intro.nextSlide();
			}
		}, AUTO_SWIPE_DELAY_MS);
	}

	function completeSwipeToNew() {
		clearAutoSwipe();
		isDragging = false;
		isCompletingDrag = true;
		dragProgress = 1;
		intro.horizontalDragProgress = 1;

		if (completeTimer) clearTimeout(completeTimer);
		completeTimer = setTimeout(() => {
			completeTimer = null;
			intro.suppressNextTransition();
			void goto('/intro/new', { keepFocus: true, noScroll: true });
		}, COMPLETE_SWIPE_MS);
	}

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
			if (completeTimer) {
				clearTimeout(completeTimer);
				completeTimer = null;
			}
			intro.horizontalDragProgress = 0;
		};
	});

	function isInteractiveTarget(target: EventTarget | null): boolean {
		if (!target || !(target instanceof Element)) return false;
		const matched = target.closest(INTERACTIVE_SELECTOR);
		return matched !== null && matched !== stageEl;
	}

	function clampProgress(value: number): number {
		return Math.max(0, Math.min(1, value));
	}

	function beginDragTracking(event: PointerEvent, fromHandle: boolean) {
		const now = performance.now();
		activePointerId = event.pointerId;
		dragStartX = dragLastX = dragPrevX = event.clientX;
		dragStartY = event.clientY;
		dragStartTime = dragLastTime = dragPrevTime = now;
		dragFromHandle = fromHandle;
		dragAxis = fromHandle ? 'horizontal' : 'pending';

		if (fromHandle) {
			clearAutoSwipe();
			dragProgress = 0;
			intro.horizontalDragProgress = 0;
			isDragging = true;
			stageEl?.setPointerCapture(event.pointerId);
		}
	}

	function handlePointerDown(event: PointerEvent) {
		if (intro.isTransitioning || isCompletingDrag) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		if (isInteractiveTarget(event.target)) return;
		beginDragTracking(event, false);
	}

	function handleHandlePointerDown(event: PointerEvent) {
		event.stopPropagation();
		if (intro.isTransitioning || isCompletingDrag) return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		beginDragTracking(event, true);
	}

	function handleHandleClick(event: MouseEvent) {
		event.stopPropagation();
		// Keyboard activation (Enter/Space) fires click with detail === 0.
		if (event.detail === 0 && !isCompletingDrag) {
			intro.nextSlide();
		}
	}

	function handlePointerMove(event: PointerEvent) {
		if (activePointerId === null || event.pointerId !== activePointerId) return;
		const dx = event.clientX - dragStartX;
		const dy = event.clientY - dragStartY;

		if (dragAxis === 'pending') {
			if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
			if (Math.abs(dx) > Math.abs(dy) * 1.1) {
				dragAxis = 'horizontal';
				clearAutoSwipe();
				dragProgress = 0;
				intro.horizontalDragProgress = 0;
				isDragging = true;
				stageEl?.setPointerCapture(event.pointerId);
			} else {
				dragAxis = 'vertical';
				return;
			}
		}

		if (dragAxis === 'horizontal') {
			const now = performance.now();
			dragPrevX = dragLastX;
			dragPrevTime = dragLastTime;
			dragLastX = event.clientX;
			dragLastTime = now;
			const travel = Math.max(1, stageWidth - peekPx);
			const next = clampProgress(-dx / travel);
			dragProgress = next;
			intro.horizontalDragProgress = next;
		}
	}

	function finishPointer(event: PointerEvent, cancelled: boolean) {
		if (activePointerId === null || event.pointerId !== activePointerId) return;
		if (stageEl?.hasPointerCapture(event.pointerId)) {
			stageEl.releasePointerCapture(event.pointerId);
		}

		const dx = event.clientX - dragStartX;
		const dy = event.clientY - dragStartY;
		const now = performance.now();
		const recentDt = now - dragPrevTime;
		const vx =
			recentDt > 0 && recentDt <= 150
				? (event.clientX - dragPrevX) / recentDt
				: (event.clientX - dragStartX) / Math.max(1, now - dragStartTime);

		const axis = dragAxis;
		const fromHandle = dragFromHandle;

		activePointerId = null;
		dragAxis = 'pending';
		dragFromHandle = false;

		if (cancelled) {
			isDragging = false;
			dragProgress = 0;
			intro.horizontalDragProgress = 0;
			return;
		}

		if (fromHandle && Math.abs(dx) <= 4) {
			isDragging = false;
			dragProgress = 0;
			intro.horizontalDragProgress = 0;
			intro.nextSlide();
			return;
		}

		if (axis === 'horizontal') {
			if (dragProgress > 0.2 || vx < -0.35) {
				completeSwipeToNew();
			} else {
				isDragging = false;
				dragProgress = 0;
				intro.horizontalDragProgress = 0;
			}
			return;
		}

		if (axis === 'vertical') {
			if (dy < -45) {
				intro.nextSlide();
			} else if (dy > 45) {
				intro.prevSlide();
			}
		}
	}
</script>

<div
	bind:this={stageEl}
	bind:clientWidth={stageWidth}
	class="horizontal-stage relative h-dvh w-full overflow-hidden"
	onpointerdown={handlePointerDown}
	onpointermove={handlePointerMove}
	onpointerup={(e) => finishPointer(e, false)}
	onpointercancel={(e) => finishPointer(e, true)}
	ontouchstart={(e) => e.stopPropagation()}
	ontouchend={(e) => e.stopPropagation()}
>
	<!-- Panel 1: Centralized, gated and extractive internet (WHITE-RED-BLUE) -->
	<div
		class="absolute inset-0 z-10"
		class:horizontal-panel-animated={panelAnimated}
		class:horizontal-panel-complete={isCompletingDrag}
		style={isDragging || isCompletingDrag
			? `transform: translate3d(${-dragProgress * Math.max(1, stageWidth)}px, 0, 0);`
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
		class:horizontal-panel-complete={isCompletingDrag}
		style={isDragging || isCompletingDrag
			? `transform: translate3d(${(1 - dragProgress) * Math.max(1, stageWidth - peekPx)}px, 0, 0);`
			: 'transform: translate3d(calc(100% - var(--peek-w)), 0, 0);'}
	>
		<button
			type="button"
			onpointerdown={handleHandlePointerDown}
			onclick={handleHandleClick}
			aria-label="Swipe left to reveal Digital Public Commons"
			class="absolute top-1/2 -left-5 z-30 flex h-24 w-10 -translate-y-1/2 cursor-grab flex-col items-center justify-center gap-1.5 rounded-2xl border border-primary/45 bg-card/95 text-primary shadow-lg backdrop-blur-sm transition-[background-color,border-color,opacity] duration-200 hover:border-primary hover:bg-secondary active:cursor-grabbing sm:-left-6 sm:h-28 sm:w-12"
			class:pointer-events-none={isCompletingDrag}
			style={`opacity: ${Math.max(0, 1 - dragProgress * 2.4)};`}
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
				isCompletingDrag
					? 'rounded-none border-l-0 shadow-none'
					: 'rounded-l-3xl border-l-2 border-primary/40 shadow-[-14px_0_36px_rgba(15,35,71,0.14)]'
			}`}
		>
			<IntroAmbientSurface />

			{#if !isCompletingDrag}
				<div
					aria-hidden="true"
					class="pointer-events-none absolute top-0 bottom-0 left-0 z-20 w-1 bg-primary/15"
				>
					{#if ready && autoSwipeActive && !isDragging}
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
