<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import FederatedAuthFlow from '$lib/components/auth/FederatedAuthFlow.svelte';

	let initialMode = $derived<'signup' | 'login'>(
		page.url.searchParams.get('mode') === 'login' ? 'login' : 'signup'
	);
</script>

<FederatedAuthFlow
	{initialMode}
	onBackToChoice={() => goto('/signup')}
	onSwitchToP2p={() => goto('/signup/p2p')}
/>
