<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { sessionStore } from '$lib/stores/session.svelte';
	import IntroAmbientSurface from '$lib/components/layout/IntroAmbientSurface.svelte';
	import AraliyaBrandHeader from '$lib/components/layout/AraliyaBrandHeader.svelte';
	import { RefreshCw } from 'lucide-svelte';

	interface Props {
		children: Snippet;
		requireInitialized?: boolean;
		unlockLabel?: string;
		onUnlock?: () => void;
	}

	let {
		children,
		requireInitialized = true,
		unlockLabel = 'Login',
		onUnlock
	}: Props = $props();
</script>

{#if requireInitialized && !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else}
	<div class="relative h-dvh w-full overflow-hidden bg-background text-foreground">
		<IntroAmbientSurface fixed />

		<AraliyaBrandHeader
			{unlockLabel}
			onBrandClick={() => goto('/intro/entry')}
			onUnlock={onUnlock ?? (() => sessionStore.openUnlockScreen())}
			onFeed={() => sessionStore.setOnboardingStep('feed')}
		/>

		<div class="relative z-10 flex h-dvh w-full items-start justify-center overflow-y-auto px-4 pt-20 pb-10 sm:items-center">
			{@render children()}
		</div>
	</div>
{/if}
