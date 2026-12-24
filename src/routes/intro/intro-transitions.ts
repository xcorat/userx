import { cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';

export type IntroTransitionDirection = 'down' | 'up' | 'left' | 'right' | 'fade' | 'none';

function prefersReducedMotion(): boolean {
	if (typeof window === 'undefined' || !window.matchMedia) return false;
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function introSlide(
	_node: Element,
	params: { direction: IntroTransitionDirection; kind: 'in' | 'out' }
): TransitionConfig {
	const { direction, kind } = params;

	if (direction === 'none') {
		return { duration: 0 };
	}

	if (prefersReducedMotion()) {
		return {
			duration: 160,
			css: (t) => `opacity: ${t};`
		};
	}

	if (direction === 'fade') {
		return {
			duration: 220,
			easing: cubicOut,
			css: (t) => `opacity: ${t};`
		};
	}

	return {
		duration: 620,
		easing: cubicOut,
		css: (t) => {
			const u = 1 - t;
			let x = 0;
			let y = 0;

			if (direction === 'down') {
				y = kind === 'in' ? u * 100 : -u * 100;
			} else if (direction === 'up') {
				y = kind === 'in' ? -u * 100 : u * 100;
			} else if (direction === 'left') {
				x = kind === 'in' ? u * 100 : -u * 100;
			} else if (direction === 'right') {
				x = kind === 'in' ? -u * 100 : u * 100;
			}

			return `transform: translate3d(${x}%, ${y}%, 0); will-change: transform;`;
		}
	};
}
