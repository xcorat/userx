import { getContext, setContext } from 'svelte';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import {
	INTRO_SLIDE_ROUTES,
	getIntroSlideFromPath,
	type IntroSlideIndex
} from '$lib/config/routes';
import { sessionStore } from '$lib/stores/session.svelte';
import type { IntroTransitionDirection } from './intro-transitions';

export type ExplainerTopic = 'pki' | 'storage' | 'value' | 'human';

export interface StepInterceptor {
	onForward?: (fromWheel?: boolean) => boolean;
	onBackward?: (fromWheel?: boolean) => boolean;
}

const INTRO_CONTEXT_KEY = Symbol('intro-context');
const LAST_SLIDE: IntroSlideIndex = 3;

export class IntroController {
	previousSlide = $state<IntroSlideIndex>(0);
	transitionDirection = $state<IntroTransitionDirection>('none');
	horizontalDragProgress = $state(0);
	isTransitioning = $state(false);
	visitedExplainers = $state<Record<ExplainerTopic, boolean>>({
		pki: false,
		storage: false,
		value: false,
		human: false
	});

	private skipNextTransition = false;
	private stepInterceptor: StepInterceptor | null = null;
	private transitionTimer: ReturnType<typeof setTimeout> | null = null;
	private wheelStepLock = false;
	private wheelStepTimer: ReturnType<typeof setTimeout> | null = null;

	get currentSlide(): IntroSlideIndex {
		return getIntroSlideFromPath(page.url.pathname);
	}

	get isExplainerRoute(): boolean {
		return page.url.pathname.startsWith('/intro/tools/');
	}

	get isExtractiveHeader(): boolean {
		return page.url.pathname === '/intro/old' && this.horizontalDragProgress < 0.45;
	}

	get isWheelLocked(): boolean {
		return this.wheelStepLock;
	}

	suppressNextTransition(): void {
		this.skipNextTransition = true;
	}

	prepareNavigation(fromPath: string | null, toPath: string | null): void {
		const fromSlide = fromPath ? getIntroSlideFromPath(fromPath) : this.currentSlide;
		const toSlide = toPath ? getIntroSlideFromPath(toPath) : this.currentSlide;
		this.previousSlide = fromSlide;

		if (this.skipNextTransition) {
			this.transitionDirection = 'none';
			this.skipNextTransition = false;
			return;
		}

		const isExplainerTransition =
			(fromPath?.startsWith('/intro/tools/') ?? false) ||
			(toPath?.startsWith('/intro/tools/') ?? false);

		let direction: IntroTransitionDirection = 'none';
		if (isExplainerTransition) {
			direction = 'fade';
		} else if (fromSlide === 1 && toSlide === 2) {
			direction = 'left';
		} else if (fromSlide === 2 && toSlide === 1) {
			direction = 'right';
		} else if (toSlide > fromSlide) {
			direction = 'down';
		} else if (toSlide < fromSlide) {
			direction = 'up';
		}

		this.transitionDirection = direction;

		if (direction !== 'none') {
			this.isTransitioning = true;
			if (this.transitionTimer) clearTimeout(this.transitionTimer);
			this.transitionTimer = setTimeout(
				() => {
					this.transitionTimer = null;
					this.isTransitioning = false;
				},
				direction === 'fade' ? 240 : 660
			);
		}
	}

	onAfterNavigate(): void {
		this.horizontalDragProgress = 0;
		sessionStore.setOnboardingStep('welcome', { navigate: false });
	}

	lockWheelStep(durationMs = 420): void {
		this.wheelStepLock = true;
		if (this.wheelStepTimer) clearTimeout(this.wheelStepTimer);
		this.wheelStepTimer = setTimeout(() => {
			this.wheelStepTimer = null;
			this.wheelStepLock = false;
		}, durationMs);
	}

	registerStepInterceptor(interceptor: StepInterceptor): () => void {
		this.stepInterceptor = interceptor;
		return () => {
			if (this.stepInterceptor === interceptor) {
				this.stepInterceptor = null;
			}
		};
	}

	tryStepForward(fromWheel = false): boolean {
		return this.stepInterceptor?.onForward?.(fromWheel) ?? false;
	}

	tryStepBackward(fromWheel = false): boolean {
		return this.stepInterceptor?.onBackward?.(fromWheel) ?? false;
	}

	markExplainerVisited(topic: ExplainerTopic): void {
		this.visitedExplainers[topic] = true;
	}

	goToSlide(index: number): void {
		const clamped = Math.max(0, Math.min(LAST_SLIDE, index)) as IntroSlideIndex;
		const targetRoute = INTRO_SLIDE_ROUTES[clamped];
		if (targetRoute && page.url.pathname !== targetRoute) {
			void goto(targetRoute, { keepFocus: true, noScroll: true });
		}
	}

	nextSlide(): void {
		if (this.currentSlide < LAST_SLIDE) {
			this.goToSlide(this.currentSlide + 1);
		} else {
			this.handleSignup();
		}
	}

	prevSlide(): void {
		if (this.currentSlide > 0) {
			this.goToSlide(this.currentSlide - 1);
		}
	}

	handleLogin(): void {
		if (sessionStore.isLoggedIn) {
			sessionStore.setOnboardingStep('feed');
		} else {
			sessionStore.openUnlockScreen();
		}
	}

	handleSignup(): void {
		sessionStore.setOnboardingStep('keypair', { navigate: false });
		void goto('/signup');
	}

	destroy(): void {
		if (this.transitionTimer) {
			clearTimeout(this.transitionTimer);
			this.transitionTimer = null;
		}
		if (this.wheelStepTimer) {
			clearTimeout(this.wheelStepTimer);
			this.wheelStepTimer = null;
		}
	}
}

export function setIntroContext(): IntroController {
	const controller = new IntroController();
	setContext(INTRO_CONTEXT_KEY, controller);
	return controller;
}

export function getIntroContext(): IntroController {
	return getContext<IntroController>(INTRO_CONTEXT_KEY);
}
