<script lang="ts">
	import type { CampaignFlow, ChannelQuestionResult } from '$lib/types';
	import { araliyaService } from '$lib/services/araliya.service';
	import { renderSafeMarkdown } from '$lib/utils/markdown';

	let {
		channelSlug,
		flow,
		onBack
	}: {
		channelSlug: string;
		flow: CampaignFlow;
		onBack: () => void;
	} = $props();

	let stepIndex = $state(0);
	let selectedLeaves = $state<string[]>([]);
	let answeredByCid = $state<Record<string, string[]>>({});
	let resultsByCid = $state<Record<string, ChannelQuestionResult>>({});
	let submitting = $state(false);
	let errorMsg = $state<string | null>(null);
	let finished = $state(false);

	const questionByCid = $derived(
		Object.fromEntries(flow.questions.map((q) => [q.cid, q]))
	);
	const totalSteps = $derived(flow.campaign.steps.length);
	const currentStep = $derived(flow.campaign.steps[stepIndex] ?? null);
	const currentQuestion = $derived(currentStep ? questionByCid[currentStep.questionCid] ?? null : null);
	const currentResult = $derived(currentQuestion ? resultsByCid[currentQuestion.cid] ?? null : null);
	const introHtml = $derived(renderSafeMarkdown(flow.campaign.introMarkdown));

	const missingPrereqs = $derived.by(() => {
		if (!currentStep) return [] as string[];
		return currentStep.prerequisiteCids.filter((cid) => !answeredByCid[cid]?.length);
	});

	$effect(() => {
		const q = currentQuestion;
		if (!q) return;
		selectedLeaves = answeredByCid[q.cid] ? [...answeredByCid[q.cid]] : [];
		errorMsg = null;
	});

	async function loadExistingProgress() {
		const answered: Record<string, string[]> = {};
		const results: Record<string, ChannelQuestionResult> = {};
		await Promise.all(
			flow.campaign.steps.map(async (step) => {
				try {
					const [mine, res] = await Promise.all([
						araliyaService.getMyChannelResponse(channelSlug, step.questionCid).catch(() => null),
						araliyaService.getChannelResults(channelSlug, step.questionCid).catch(() => null)
					]);
					if (mine && mine.length > 0) answered[step.questionCid] = mine;
					if (res) results[step.questionCid] = res;
				} catch {
					// Ignore per-step read failures (e.g. unauthenticated visitor).
				}
			})
		);
		answeredByCid = answered;
		resultsByCid = results;
	}

	$effect(() => {
		void flow.campaign.id;
		void loadExistingProgress();
	});

	function toggleLeaf(leafHex: string) {
		if (!currentQuestion) return;
		if (currentQuestion.multiple) {
			if (selectedLeaves.includes(leafHex)) {
				selectedLeaves = selectedLeaves.filter((l) => l !== leafHex);
			} else {
				selectedLeaves = [...selectedLeaves, leafHex];
			}
		} else {
			selectedLeaves = [leafHex];
		}
	}

	async function submitCurrent() {
		if (!currentQuestion || selectedLeaves.length === 0) return;
		submitting = true;
		errorMsg = null;
		try {
			await araliyaService.putChannelResponse(channelSlug, currentQuestion.cid, selectedLeaves);
			answeredByCid = {
				...answeredByCid,
				[currentQuestion.cid]: [...selectedLeaves]
			};
			const res = await araliyaService.getChannelResults(channelSlug, currentQuestion.cid);
			resultsByCid = { ...resultsByCid, [currentQuestion.cid]: res };
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			submitting = false;
		}
	}

	function goNext() {
		if (stepIndex + 1 < totalSteps) {
			stepIndex += 1;
		} else {
			finished = true;
		}
	}

	function goPrev() {
		finished = false;
		if (stepIndex > 0) stepIndex -= 1;
	}
</script>

<div class="space-y-5">
	<div class="flex items-center justify-between gap-3">
		<button
			type="button"
			onclick={onBack}
			class="text-sm font-medium text-muted-foreground transition hover:text-foreground"
		>
			← Back to channel
		</button>
		{#if !finished && totalSteps > 0}
			<span class="font-mono text-xs text-muted-foreground">
				Step {stepIndex + 1} of {totalSteps}
			</span>
		{/if}
	</div>

	<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
		<h1 class="text-xl font-bold tracking-tight text-foreground">{flow.campaign.title}</h1>
		{#if introHtml && stepIndex === 0 && !finished}
			<div class="mt-2">{@html introHtml}</div>
		{/if}

		{#if totalSteps > 0}
			<div class="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
				<div
					class="h-full rounded-full bg-primary transition-all duration-300"
					style={`width: ${finished ? 100 : Math.round(((stepIndex + 1) / totalSteps) * 100)}%`}
				></div>
			</div>
		{/if}
	</div>

	{#if finished}
		<div class="rounded-xl border border-border bg-card p-6 text-center shadow-sm">
			<h2 class="text-lg font-semibold text-foreground">Campaign complete</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				You answered {Object.keys(answeredByCid).length} of {totalSteps} questions in this campaign.
			</p>
			<div class="mt-5 flex justify-center gap-3">
				<button
					type="button"
					onclick={goPrev}
					class="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
				>
					Review answers
				</button>
				<button
					type="button"
					onclick={onBack}
					class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
				>
					Done
				</button>
			</div>
		</div>
	{:else if currentStep && currentQuestion}
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<div class="flex flex-wrap items-center gap-2 text-xs">
				<span
					class="rounded-full px-2 py-0.5 font-medium {currentStep.required
						? 'bg-primary/10 text-primary'
						: 'bg-muted text-muted-foreground'}"
				>
					{currentStep.required ? 'Required' : 'Optional'}
				</span>
				{#if currentQuestion.multiple}
					<span class="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
						Multiple choice
					</span>
				{/if}
				{#if missingPrereqs.length > 0}
					<span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-600 dark:text-amber-400">
						Recommended prerequisite unanswered (relay gating in Phase 2)
					</span>
				{/if}
			</div>

			<h2 class="mt-4 text-lg font-semibold text-foreground">{currentQuestion.text}</h2>

			<div class="mt-4 space-y-2.5">
				{#each currentQuestion.options as opt (opt.leafHex)}
					{@const isSelected = selectedLeaves.includes(opt.leafHex)}
					{@const count = currentResult?.counts[opt.leafHex] ?? 0}
					{@const pct =
						currentResult && currentResult.totalResponses > 0
							? Math.round((count / currentResult.totalResponses) * 100)
							: 0}
					<button
						type="button"
						onclick={() => toggleLeaf(opt.leafHex)}
						class="relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-4 py-3 text-left text-sm transition {isSelected
							? 'border-primary bg-primary/10 text-foreground'
							: 'border-border bg-background text-foreground hover:border-primary/40'}"
					>
						{#if answeredByCid[currentQuestion.cid]?.length && currentResult}
							<span
								class="pointer-events-none absolute inset-y-0 left-0 bg-primary/10 transition-all"
								style={`width: ${pct}%`}
							></span>
						{/if}
						<span class="relative z-10 font-medium">{opt.text}</span>
						{#if answeredByCid[currentQuestion.cid]?.length && currentResult}
							<span class="relative z-10 font-mono text-xs text-muted-foreground">
								{count} ({pct}%)
							</span>
						{/if}
					</button>
				{/each}
			</div>

			{#if errorMsg}
				<p class="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
					{errorMsg}
				</p>
			{/if}

			<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
				<button
					type="button"
					onclick={goPrev}
					disabled={stepIndex === 0}
					class="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-40"
				>
					Previous
				</button>

				<div class="flex items-center gap-2">
					{#if !currentStep.required}
						<button
							type="button"
							onclick={goNext}
							class="rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
						>
							Skip
						</button>
					{/if}
					<button
						type="button"
						onclick={submitCurrent}
						disabled={submitting || selectedLeaves.length === 0}
						class="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
					>
						{submitting
							? 'Saving...'
							: answeredByCid[currentQuestion.cid]?.length
								? 'Update answer'
								: 'Submit answer'}
					</button>
					<button
						type="button"
						onclick={goNext}
						disabled={currentStep.required && !answeredByCid[currentQuestion.cid]?.length}
						class="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-40"
					>
						{stepIndex + 1 < totalSteps ? 'Next' : 'Finish'}
					</button>
				</div>
			</div>
		</div>
	{:else}
		<div class="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
			No visible questions in this campaign.
		</div>
	{/if}
</div>
