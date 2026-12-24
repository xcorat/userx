<script lang="ts">
	import { INTRO_SLIDE_LABELS, type IntroSlideIndex } from '$lib/config/routes';

	interface Props {
		currentSlide: IntroSlideIndex;
		onSelect: (index: number) => void;
	}

	let { currentSlide, onSelect }: Props = $props();
</script>

<nav
	aria-label="Onboarding progress"
	class="fixed top-1/2 right-3 z-30 flex -translate-y-1/2 flex-col items-center gap-3 sm:right-5"
>
	{#each INTRO_SLIDE_LABELS as label, idx (idx)}
		<button
			type="button"
			onclick={() => onSelect(idx)}
			aria-label={label}
			aria-current={currentSlide === idx ? 'step' : undefined}
			class={`cursor-pointer rounded-full transition-all duration-300 ${
				currentSlide === idx
					? 'h-6 w-2.5 bg-primary'
					: 'h-2.5 w-2.5 bg-foreground/25 hover:bg-foreground/50'
			}`}
		></button>
	{/each}
</nav>
