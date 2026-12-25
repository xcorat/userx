<script lang="ts">
	import { goto } from '$app/navigation';
	import { getDefaultRouteForSession } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';
	import QuestionFeed from '$lib/components/feed/QuestionFeed.svelte';
	import { RefreshCw } from 'lucide-svelte';

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		const hash = window.location.hash;
		if (
			hash &&
			(hash.includes('magic_token=') ||
				hash.includes('oauth_provider=') ||
				hash.includes('oauth_error=') ||
				hash.includes('oauth_linked='))
		) {
			goto(`/auth/callback${hash}`, { replaceState: true });
			return;
		}
		const target = getDefaultRouteForSession(sessionStore);
		if (target !== '/') {
			goto(target, { replaceState: true });
			return;
		}
		sessionStore.setActiveTab('feed');
	});
</script>

{#if !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else if sessionStore.isLoggedIn && !sessionStore.isVouchExpired && sessionStore.onboardingStep === 'feed'}
	<QuestionFeed />
{/if}
