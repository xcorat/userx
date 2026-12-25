<script lang="ts">
	import type { Snippet } from 'svelte';
	import AuthPageShell from '$lib/components/auth/AuthPageShell.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<AuthPageShell>
	{@render children()}
</AuthPageShell>
