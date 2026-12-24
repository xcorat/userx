<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { getIntroContext } from '../intro-context.svelte';
	import PeerMeshArt from './PeerMeshArt.svelte';

	const FIRST_REVEAL_DELAY_MS = 2100;
	const STEP_REVEAL_DELAY_MS = 1900;

	const COMMONS_POINTS = [
		{
			id: 'own-data',
			prefix: 'where ',
			highlight: 'YOU',
			suffix: ' own your data,',
			highlightClass: 'text-accent'
		},
		{
			id: 'collective-infra',
			prefix: 'where we manage infrastructure ',
			highlight: 'collectively,',
			suffix: '',
			highlightClass: 'text-primary'
		},
		{
			id: 'democratic-value',
			prefix: 'And ',
			highlight: 'democratically',
			suffix: ' manage the value we create',
			highlightClass: 'text-info'
		}
	] as const;

	const intro = getIntroContext();

	let ready = $state(false);
	let stage = $state<0 | 1 | 2 | 3>(untrack(() => (intro.previousSlide > 2 ? 3 : 0)));
	let autoTimer: ReturnType<typeof setTimeout> | null = null;

	let swipePointerId: number | null = null;
	let swipeStartX = 0;
	let swipeStartY = 0;

	function clearAutoTimer() {
		if (autoTimer) {
			clearTimeout(autoTimer);
			autoTimer = null;
		}
	}

	function startAutoReveal() {
		clearAutoTimer();
		const scheduleNext = (delay: number) => {
			autoTimer = setTimeout(() => {
				autoTimer = null;
				if (stage < 3) {
					stage = (stage + 1) as 0 | 1 | 2 | 3;
					if (stage < 3) {
						scheduleNext(STEP_REVEAL_DELAY_MS);
					}
				}
			}, delay);
		};
		if (stage < 3) {
			scheduleNext(FIRST_REVEAL_DELAY_MS);
		}
	}

	onMount(() => {
		const frame = requestAnimationFrame(() => {
			ready = true;
			if (stage < 3) {
				startAutoReveal();
			}
		});
		return () => {
			cancelAnimationFrame(frame);
			clearAutoTimer();
		};
	});

	$effect(() => {
		return intro.registerStepInterceptor({
			onForward(fromWheel = false) {
				if (stage < 3) {
					clearAutoTimer();
					stage = (stage + 1) as 0 | 1 | 2 | 3;
					if (fromWheel) intro.lockWheelStep();
					return true;
				}
				return false;
			},
			onBackward(fromWheel = false) {
				if (stage > 0) {
					clearAutoTimer();
					stage = (stage - 1) as 0 | 1 | 2 | 3;
					if (fromWheel) intro.lockWheelStep();
					return true;
				}
				return false;
			}
		});
	});

	function handlePointerDown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		swipePointerId = event.pointerId;
		swipeStartX = event.clientX;
		swipeStartY = event.clientY;
	}

	function handlePointerUp(event: PointerEvent) {
		if (swipePointerId === null || event.pointerId !== swipePointerId) return;
		const dx = event.clientX - swipeStartX;
		const dy = event.clientY - swipeStartY;
		swipePointerId = null;

		if (dx > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
			clearAutoTimer();
			intro.prevSlide();
		}
	}
</script>

<section
	class="intro-screen"
	class:is-active={ready}
	aria-label="Towards a Digital Public Commons"
	onpointerdown={handlePointerDown}
	onpointerup={handlePointerUp}
	onpointercancel={() => (swipePointerId = null)}
>
	<div class="flex w-full max-w-4xl flex-col items-center px-4 text-center">
		<div class="mb-3 w-full max-w-[240px] sm:mb-5 sm:max-w-[320px]">
			<PeerMeshArt />
		</div>

		<p class="intro-reveal delay-1 mb-2 text-xs font-medium tracking-[0.24em] text-info uppercase sm:text-sm">
			Peer-to-Peer Sovereignty
		</p>
		<h2 class="intro-reveal delay-2 font-serif-hero text-[clamp(1.75rem,4.8vw,3.35rem)] leading-[1.1] font-semibold tracking-tight text-foreground">
			Towards a digital public commons
		</h2>

		<!-- Unified Progressive Bullet List (each item shrinks smoothly in place) -->
		<ul
			class="commons-list mt-4 flex w-full max-w-2xl flex-col text-left sm:mt-5"
			class:has-settled={stage > 0}
		>
			{#each COMMONS_POINTS as pt, idx (pt.id)}
				<li
					class="commons-row"
					class:is-upcoming={idx > stage}
					class:is-active={idx === stage}
					class:is-settled={idx < stage}
					aria-hidden={idx > stage ? 'true' : undefined}
				>
					<div class="commons-row-inner">
						<div class="commons-item">
							<span class="commons-dot" aria-hidden="true"></span>
							<span class="commons-text font-serif-hero">
								{pt.prefix}<strong class={`font-semibold ${pt.highlightClass}`}>{pt.highlight}</strong>{pt.suffix}
							</span>
						</div>
					</div>
				</li>
			{/each}
		</ul>

		<!-- Stage Dots -->
		<div class="mt-2 flex items-center gap-2" aria-hidden="true">
			{#each COMMONS_POINTS as pt, idx (pt.id)}
				<span
					class={`h-1.5 rounded-full transition-all duration-300 ${
						idx < stage
							? 'w-5 bg-primary'
							: idx === stage
								? 'w-6 bg-accent'
								: 'w-2 bg-foreground/20'
					}`}
				></span>
			{/each}
		</div>

		<button
			type="button"
			onclick={() => intro.nextSlide()}
			class="intro-reveal delay-3 mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-primary/35 bg-card/95 px-6 py-2.5 text-sm font-medium text-foreground shadow-sm transition hover:bg-secondary sm:mt-6 sm:py-3"
		>
			<span>Continue</span>
			<svg class="intro-chevron-bounce h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
			</svg>
		</button>

		<div class="intro-reveal delay-3 mt-3 flex items-center justify-center gap-3 text-xs">
			<button
				type="button"
				onclick={() => intro.handleLogin()}
				class="cursor-pointer font-medium text-muted-foreground underline-offset-4 transition hover:text-foreground hover:underline"
			>
				Login
			</button>
			<span aria-hidden="true" class="text-foreground/30">·</span>
			<button
				type="button"
				onclick={() => intro.handleSignup()}
				class="cursor-pointer font-medium text-primary underline-offset-4 transition hover:text-primary/80 hover:underline"
			>
				Signup
			</button>
		</div>
	</div>
</section>

<style>
	.commons-list {
		border-radius: 1rem;
		border: 1px solid transparent;
		background-color: transparent;
		padding: 0.25rem 0.75rem;
		box-shadow: 0 0 0 transparent;
		transition:
			border-color 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			background-color 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			padding 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			box-shadow 0.55s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.commons-list.has-settled {
		border-color: var(--border);
		background-color: color-mix(in oklab, var(--card) 90%, transparent);
		padding: 0.875rem 1.25rem;
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
	}

	@media (min-width: 640px) {
		.commons-list.has-settled {
			padding: 1rem 1.5rem;
		}
	}

	.commons-row {
		display: grid;
		grid-template-rows: 1fr;
		opacity: 1;
		transform: translateY(0);
		transition:
			grid-template-rows 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.5s ease,
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.commons-row.is-upcoming {
		grid-template-rows: 0fr;
		opacity: 0;
		transform: translateY(14px);
		pointer-events: none;
	}

	.commons-row-inner {
		overflow: hidden;
		min-height: 0;
	}

	.commons-item {
		display: flex;
		align-items: baseline;
		gap: 0.65rem;
		padding: 0.65rem 0;
		transition: padding 0.55s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.commons-row.is-settled .commons-item {
		padding: 0.32rem 0;
	}

	.commons-dot {
		flex-shrink: 0;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 9999px;
		background-color: var(--accent);
		transform: translateY(-0.14em) scale(1.15);
		opacity: 0.9;
		transition:
			background-color 0.5s ease,
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.45s ease;
	}

	.commons-row.is-settled .commons-dot {
		background-color: var(--primary);
		transform: translateY(-0.08em) scale(0.95);
		opacity: 1;
	}

	.commons-text {
		color: var(--foreground);
		font-size: clamp(1.35rem, 3.6vw, 2.3rem);
		line-height: 1.24;
		font-weight: 500;
		opacity: 1;
		transition:
			font-size 0.58s cubic-bezier(0.22, 1, 0.36, 1),
			line-height 0.58s cubic-bezier(0.22, 1, 0.36, 1),
			font-weight 0.45s ease,
			opacity 0.5s ease;
	}

	.commons-row.is-settled .commons-text {
		font-size: 0.95rem;
		line-height: 1.4;
		font-weight: 400;
		opacity: 0.9;
	}

	@media (min-width: 640px) {
		.commons-row.is-settled .commons-text {
			font-size: 1.0625rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.commons-list,
		.commons-row,
		.commons-item,
		.commons-dot,
		.commons-text {
			transition-duration: 0.2s;
		}
	}
</style>
