<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { sessionStore } from '$lib/stores/session.svelte';
	import IntroAmbientSurface from '$lib/components/onboarding/IntroAmbientSurface.svelte';
	import AraliyaBrandHeader from '$lib/components/onboarding/AraliyaBrandHeader.svelte';
	import FederatedAuthScreen from '$lib/components/onboarding/FederatedAuthScreen.svelte';
	import { RefreshCw } from 'lucide-svelte';

	let initialMode = $derived<'signup' | 'login'>(
		page.url.searchParams.get('mode') === 'login' ? 'login' : 'signup'
	);
</script>

{#if !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else}
	<div class="relative h-dvh w-full overflow-hidden bg-background text-foreground">
		<IntroAmbientSurface fixed />

		<AraliyaBrandHeader
			unlockLabel="Login"
			onBrandClick={() => goto('/intro/entry')}
			onUnlock={() => sessionStore.openUnlockScreen()}
			onFeed={() => sessionStore.setOnboardingStep('feed')}
		/>

		<div class="relative z-10 flex h-dvh w-full items-start justify-center overflow-y-auto px-4 pt-20 pb-10 sm:items-center">
			<FederatedAuthScreen
				{initialMode}
				onBackToChoice={() => goto('/signup')}
				onSwitchToP2p={() => goto('/signup/p2p')}
			/>
		</div>
	</div>
{/if}
