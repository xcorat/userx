<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ONBOARDING_ROUTE_META, getRouteForOnboardingStep } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';
	import RelayStatusPill from '$lib/components/relay/RelayStatusPill.svelte';
	import { RefreshCw } from 'lucide-svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let isExpiredRoute = $derived(page.url.pathname === '/onboarding/vouch-expired');
	let stepMeta = $derived(ONBOARDING_ROUTE_META[page.url.pathname] ?? null);
	let canRender = $derived(
		sessionStore.isInitialized &&
			sessionStore.isLoggedIn &&
			sessionStore.isVouchExpired === isExpiredRoute
	);

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		if (!sessionStore.isLoggedIn) {
			goto(sessionStore.wantsUnlockScreen ? '/login' : '/intro/entry', { replaceState: true });
			return;
		}
		if (sessionStore.isVouchExpired && !isExpiredRoute) {
			goto('/onboarding/vouch-expired', { replaceState: true });
			return;
		}
		if (!sessionStore.isVouchExpired && isExpiredRoute) {
			goto(getRouteForOnboardingStep(sessionStore.onboardingStep), { replaceState: true });
		}
	});
</script>

{#if !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else if canRender}
	<div class="flex h-full flex-col gap-4 overflow-y-auto px-5 py-6 md:px-8">
		{#if stepMeta}
			<RelayStatusPill
				stepLabel={stepMeta.stepLabel}
				onBack={stepMeta.backStep
					? () => sessionStore.setOnboardingStep(stepMeta.backStep!)
					: undefined}
			/>
		{/if}
		{@render children()}
	</div>
{/if}
