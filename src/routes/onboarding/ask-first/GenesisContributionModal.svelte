<script lang="ts">
	import type { OnboardingManifestQuestion } from '$lib/config/onboarding.manifest';
	import { Button } from '$lib/components/ui/button';
	import { ArrowRight } from 'lucide-svelte';

	interface Props {
		question: OnboardingManifestQuestion | null;
		selectedContribution: string;
		onFinish: (saveResponse: boolean) => void | Promise<void>;
	}

	let {
		question,
		selectedContribution = $bindable(''),
		onFinish
	}: Props = $props();

	let options = $derived(question?.answers ?? []);
</script>

<div
	class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-5 py-6 backdrop-blur-sm"
	role="presentation"
>
	<div
		role="dialog"
		tabindex="-1"
		aria-modal="true"
		aria-labelledby="genesis-contribution-title"
		class="w-full max-w-md space-y-5 rounded-2xl border border-primary/30 bg-card p-5 shadow-2xl"
	>
		<div class="space-y-1.5">
			<p class="font-mono text-xs uppercase tracking-widest text-primary">
				A private question from Genesis
			</p>
			<h2 id="genesis-contribution-title" class="font-heading text-xl font-bold">
				{question?.text ?? 'Contribution question unavailable'}
			</h2>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Choose one. Your response will be saved privately and won’t appear on the public ledger.
			</p>
		</div>

		<fieldset class="space-y-2">
			<legend class="sr-only">Ways you would contribute</legend>
			{#each options as option (option.id)}
				<label
					class={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-colors hover:border-primary/50 ${
						selectedContribution === option.text
							? 'border-primary bg-primary/5'
							: 'border-border/80 bg-background/50'
					}`}
				>
					<input
						type="radio"
						name="genesis-contribution"
						value={option.text}
						bind:group={selectedContribution}
						class="h-4 w-4 accent-[var(--primary)]"
					/>
					<span>{option.text}</span>
				</label>
			{/each}
		</fieldset>

		<div class="flex gap-2">
			<Button
				type="button"
				variant="outline"
				onclick={() => onFinish(false)}
				class="h-11 flex-1 cursor-pointer"
			>
				Skip
			</Button>
			<Button
				type="button"
				onclick={() => onFinish(true)}
				disabled={!selectedContribution}
				class="h-11 flex-1 cursor-pointer"
			>
				Continue
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		</div>
	</div>
</div>
