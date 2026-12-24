<script lang="ts">
	import { goto } from '$app/navigation';
	import { getDefaultRouteForSession } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		const target = getDefaultRouteForSession(sessionStore);
		goto(target === '/onboarding' ? '/onboarding/vouch' : target, { replaceState: true });
	});
</script>
