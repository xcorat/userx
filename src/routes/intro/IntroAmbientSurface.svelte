<script lang="ts">
	import { themeStore } from '$lib/stores/theme.svelte';

	interface Props {
		fixed?: boolean;
	}

	let { fixed = false }: Props = $props();
	let decoration = $derived(themeStore.currentTheme.decoration);
</script>

<div class={`pointer-events-none inset-0 z-0 ${fixed ? 'fixed' : 'absolute'}`}>
	{#if decoration === 'grid'}
		<div class="theme-deco-grid absolute inset-0 opacity-35"></div>
	{:else if decoration === 'aura'}
		<div class="theme-deco-aura absolute inset-0"></div>
	{:else if decoration === 'editorial'}
		<div class="theme-deco-editorial absolute inset-0"></div>
	{:else if decoration === 'paper'}
		<div class="theme-deco-paper absolute inset-0"></div>
	{/if}
	<div class="intro-bg-glow absolute inset-0"></div>
</div>
