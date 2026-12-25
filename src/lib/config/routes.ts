import type { OnboardingStep } from '$lib/types';

export interface OnboardingRouteMeta {
	stepLabel: string;
	backStep?: OnboardingStep;
}

export const ONBOARDING_ROUTE_META: Record<string, OnboardingRouteMeta> = {
	'/onboarding/vouch': { stepLabel: 'Step 2 / 8', backStep: 'keypair' },
	'/onboarding/vouch-expired': { stepLabel: 'Vouch Expired' },
	'/onboarding/handle': { stepLabel: 'Step 3 / 8', backStep: 'vouch' },
	'/onboarding/custody': { stepLabel: 'Step 4 / 8', backStep: 'handle' },
	'/onboarding/details': { stepLabel: 'Step 5 / 8', backStep: 'custody' },
	'/onboarding/demo-public': { stepLabel: 'Step 6 / 8', backStep: 'details' },
	'/onboarding/demo-sponsored': { stepLabel: 'Step 7 / 8', backStep: 'demo-public' },
	'/onboarding/ask-first': { stepLabel: 'Step 8 / 8', backStep: 'demo-sponsored' }
};

export const INTRO_SLIDE_ROUTES = [
	'/intro/entry',
	'/intro/old',
	'/intro/new',
	'/intro/tools'
] as const;

export const INTRO_SLIDE_LABELS = [
	'Screen 1: Digital Commons',
	'Screen 2: Extractive Internet',
	'Screen 3: Digital Public Commons',
	'Screen 4: Planting the Seeds & Tools'
] as const;

export type IntroSlideIndex = 0 | 1 | 2 | 3;

export const INTRO_LAST_SLIDE: IntroSlideIndex = (INTRO_SLIDE_ROUTES.length -
	1) as IntroSlideIndex;

export function getIntroSlideFromPath(pathname: string): IntroSlideIndex {
	if (pathname === '/intro/old') return 1;
	if (pathname === '/intro/new') return 2;
	if (pathname.startsWith('/intro/tools')) return 3;
	return 0;
}

export function getRouteForOnboardingStep(step: OnboardingStep): string {
	switch (step) {
		case 'unlock':
			return '/login';
		case 'welcome':
			return '/intro/entry';
		case 'keypair':
			return '/signup';
		case 'vouch':
			return '/onboarding/vouch';
		case 'vouch-expired':
			return '/onboarding/vouch-expired';
		case 'handle':
			return '/onboarding/handle';
		case 'custody':
			return '/onboarding/custody';
		case 'details':
			return '/onboarding/details';
		case 'demo-public':
			return '/onboarding/demo-public';
		case 'demo-sponsored':
			return '/onboarding/demo-sponsored';
		case 'ask-first':
			return '/onboarding/ask-first';
		case 'feed':
			return '/';
	}
}

export function getDefaultRouteForSession(session: {
	isLoggedIn: boolean;
	wantsUnlockScreen: boolean;
	isVouchExpired: boolean;
	onboardingStep: OnboardingStep;
}): string {
	if (!session.isLoggedIn) {
		if (session.wantsUnlockScreen) {
			return '/login';
		}
		if (session.onboardingStep === 'keypair') return '/signup';
		return '/intro/entry';
	}
	if (session.isVouchExpired) {
		return '/onboarding/vouch-expired';
	}
	return getRouteForOnboardingStep(session.onboardingStep);
}
