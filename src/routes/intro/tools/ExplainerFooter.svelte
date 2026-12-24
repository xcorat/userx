<script lang="ts">
	import { getIntroContext } from '../intro-context.svelte';

	interface Props {
		corporate?: boolean;
		onBack?: () => void;
		showToolsLink?: boolean;
		nextLabel?: string;
		onNext?: () => void;
	}

	let {
		corporate = false,
		onBack,
		showToolsLink = false,
		nextLabel,
		onNext
	}: Props = $props();

	const intro = getIntroContext();
</script>

<div class="flex flex-wrap items-center justify-between gap-2.5 pt-2">
	{#if onBack}
		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={onBack}
				class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
			>
				← Back
			</button>
			{#if showToolsLink}
				<a
					href="/intro/tools"
					class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
				>
					Back to Tools
				</a>
			{/if}
		</div>
	{:else}
		<a
			href="/intro/tools"
			class={`cursor-pointer rounded-full border px-4 py-2.5 text-xs font-medium transition ${
				corporate
					? 'border-[#1d4ed8]/25 bg-white text-[#1d4ed8] hover:bg-[#eff6ff]'
					: 'border-border bg-card text-foreground hover:bg-secondary'
			}`}
		>
			← Back to Tools
		</a>
	{/if}

	{#if nextLabel && onNext}
		<button
			type="button"
			onclick={onNext}
			class={`cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold transition sm:text-sm ${
				corporate
					? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
					: 'bg-primary text-primary-foreground hover:bg-primary/90'
			}`}
		>
			{nextLabel}
		</button>
	{:else}
		<button
			type="button"
			onclick={() => intro.handleSignup()}
			class="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
		>
			Join →
		</button>
	{/if}
</div>
