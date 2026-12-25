<script lang="ts">
	import type {
		CampaignFlow,
		CampaignPublicConfig,
		CampaignVisibility,
		ChannelQuestionResult,
		PrivateCampaignAnswerEntry,
		PrivateCampaignState
	} from '$lib/types';
	import { araliyaService } from '$lib/services/araliya.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import {
		computeCampaignScore,
		renderCampaignResultMarkdown
	} from '$lib/utils/campaign-scoring';
	import { renderSafeMarkdown } from '$lib/utils/markdown';
	import { BarChart3, Globe, Lock } from 'lucide-svelte';

	let {
		channelSlug,
		flow,
		config = null,
		onBack
	}: {
		channelSlug: string;
		flow: CampaignFlow;
		config?: CampaignPublicConfig | null;
		onBack: () => void;
	} = $props();

	let stepIndex = $state(0);
	let selectedLeaves = $state<string[]>([]);
	let answeredByCid = $state<Record<string, string[]>>({});
	let visibilityByCid = $state<Record<string, CampaignVisibility>>({});
	let publicOnRelayByCid = $state<Record<string, boolean>>({});
	let resultsByCid = $state<Record<string, ChannelQuestionResult>>({});
	let defaultVisibility = $state<CampaignVisibility>('public');
	let currentVisibility = $state<CampaignVisibility>('public');
	let submitting = $state(false);
	let savingDefault = $state(false);
	let errorMsg = $state<string | null>(null);
	let finished = $state(false);

	const allowToggle = $derived(config?.allowVisibilityToggle !== false);
	const canSubmit = $derived(sessionStore.isLoggedIn && !sessionStore.isPendingVouch);

	const questionByCid = $derived(
		Object.fromEntries(flow.questions.map((q) => [q.cid, q]))
	);
	const totalSteps = $derived(flow.campaign.steps.length);
	const answeredCount = $derived(
		Object.values(answeredByCid).filter((v) => v && v.length > 0).length
	);
	const currentStep = $derived(flow.campaign.steps[stepIndex] ?? null);
	const currentQuestion = $derived(
		currentStep ? (questionByCid[currentStep.questionCid] ?? null) : null
	);
	const currentResult = $derived(
		currentQuestion ? (resultsByCid[currentQuestion.cid] ?? null) : null
	);
	const introHtml = $derived(renderSafeMarkdown(flow.campaign.introMarkdown));

	const computedScore = $derived(
		config?.scoring ? computeCampaignScore(config, answeredByCid, flow.questions) : null
	);
	const hasScoringResult = $derived(
		Boolean(config?.scoring && config?.resultMarkdown && computedScore && computedScore.totalScoredAnswers > 0)
	);
	const resultHtml = $derived.by(() => {
		if (!config || !computedScore || !config.resultMarkdown) return '';
		const md = renderCampaignResultMarkdown(config, computedScore, answeredCount, totalSteps);
		return renderSafeMarkdown(md);
	});

	const missingPrereqs = $derived.by(() => {
		if (!currentStep) return [] as string[];
		return currentStep.prerequisiteCids.filter((cid) => !answeredByCid[cid]?.length);
	});

	const currentSavedVisibility = $derived(
		currentQuestion ? (visibilityByCid[currentQuestion.cid] ?? null) : null
	);
	const currentSavedLeaves = $derived(
		currentQuestion ? (answeredByCid[currentQuestion.cid] ?? []) : []
	);
	const hasVisibilityChanged = $derived(
		currentSavedLeaves.length > 0 && currentSavedVisibility !== currentVisibility
	);

	// Reset campaign default visibility when switching campaigns/configs.
	$effect(() => {
		defaultVisibility = config?.defaultVisibility ?? 'public';
	});

	// Sync active question draft selection & visibility whenever step changes.
	$effect(() => {
		const q = currentQuestion;
		if (!q) return;
		selectedLeaves = answeredByCid[q.cid] ? [...answeredByCid[q.cid]] : [];
		currentVisibility = visibilityByCid[q.cid] ?? defaultVisibility;
		errorMsg = null;
	});

	// Lazily fetch public relay results for the active step so 32-step campaigns stay snappy.
	$effect(() => {
		const q = currentQuestion;
		if (!q || resultsByCid[q.cid]) return;
		void araliyaService
			.getChannelResults(channelSlug, q.cid)
			.then((res) => {
				resultsByCid = { ...resultsByCid, [q.cid]: res };
			})
			.catch(() => {
				// Ignore transient read failures.
			});
	});

	async function loadExistingProgress() {
		const nextAnswered: Record<string, string[]> = {};
		const nextVis: Record<string, CampaignVisibility> = {};
		const nextPublicOnRelay: Record<string, boolean> = {};
		const nextResults: Record<string, ChannelQuestionResult> = {};

		// 1. Load encrypted private campaign state in a single RPC if unlocked.
		if (sessionStore.isLoggedIn) {
			try {
				const priv = await araliyaService.getPrivateCampaignState(
					channelSlug,
					flow.campaign.slug
				);
				if (priv) {
					defaultVisibility = priv.defaultVisibility;
					for (const [cid, entry] of Object.entries(priv.answers)) {
						if (entry?.selected?.length) {
							nextAnswered[cid] = entry.selected;
							nextVis[cid] = entry.visibility === 'private' ? 'private' : 'public';
						}
					}
				}
			} catch {
				// Vault may not yet be unlocked or private doc may not exist.
			}
		}

		// 2. Check existing public responses in chunks to avoid flooding Iroh streams.
		const CHUNK_SIZE = 8;
		const steps = flow.campaign.steps;
		for (let i = 0; i < steps.length; i += CHUNK_SIZE) {
			const chunk = steps.slice(i, i + CHUNK_SIZE);
			await Promise.all(
				chunk.map(async (step) => {
					try {
						const mine = sessionStore.isLoggedIn
							? await araliyaService
									.getMyChannelResponse(channelSlug, step.questionCid)
									.catch(() => null)
							: null;
						if (mine && mine.length > 0) {
							nextPublicOnRelay[step.questionCid] = true;
							if (!nextAnswered[step.questionCid]) {
								nextAnswered[step.questionCid] = mine;
								nextVis[step.questionCid] = 'public';
							}
						}
					} catch {
						// Ignore per-step read errors.
					}
				})
			);
		}

		answeredByCid = nextAnswered;
		visibilityByCid = nextVis;
		publicOnRelayByCid = nextPublicOnRelay;
		resultsByCid = { ...nextResults, ...resultsByCid };
	}

	$effect(() => {
		void flow.campaign.id;
		void loadExistingProgress();
	});

	function buildPrivateState(
		nextDefVis: CampaignVisibility,
		nextAnswered: Record<string, string[]>,
		nextVis: Record<string, CampaignVisibility>
	): PrivateCampaignState {
		const now = Date.now();
		const answers: Record<string, PrivateCampaignAnswerEntry> = {};
		for (const [cid, sel] of Object.entries(nextAnswered)) {
			if (!sel || sel.length === 0) continue;
			answers[cid] = {
				selected: sel,
				visibility: nextVis[cid] ?? nextDefVis,
				updatedAtMs: now
			};
		}
		return {
			schemaVersion: 1,
			defaultVisibility: nextDefVis,
			answers,
			updatedAtMs: now
		};
	}

	async function setDefaultVisibility(vis: CampaignVisibility) {
		defaultVisibility = vis;
		if (currentQuestion && !answeredByCid[currentQuestion.cid]?.length) {
			currentVisibility = vis;
		}
		if (!canSubmit) return;
		savingDefault = true;
		try {
			const state = buildPrivateState(vis, answeredByCid, visibilityByCid);
			await araliyaService.putPrivateCampaignState(channelSlug, flow.campaign.slug, state);
		} catch (err) {
			errorMsg = err instanceof Error ? err.message : String(err);
		} finally {
			savingDefault = false;
		}
	}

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
		if (!canSubmit) {
			errorMsg = sessionStore.isPendingVouch
				? 'Answering unlocks once your vouch is approved.'
				: 'Please unlock your account to submit answers.';
			return;
		}
		submitting = true;
		errorMsg = null;
		const cid = currentQuestion.cid;
		const wasPublicOnRelay = Boolean(publicOnRelayByCid[cid]);
		try {
			// Sync public table first or delete public row if switching public -> private.
			if (currentVisibility === 'public') {
				await araliyaService.putChannelResponse(channelSlug, cid, selectedLeaves);
				publicOnRelayByCid = { ...publicOnRelayByCid, [cid]: true };
			} else if (wasPublicOnRelay) {
				await araliyaService.deleteChannelResponse(channelSlug, cid);
				publicOnRelayByCid = { ...publicOnRelayByCid, [cid]: false };
			}

			const nextAnswered = {
				...answeredByCid,
				[cid]: [...selectedLeaves]
			};
			const nextVis = {
				...visibilityByCid,
				[cid]: currentVisibility
			};
			const state = buildPrivateState(defaultVisibility, nextAnswered, nextVis);
			await araliyaService.putPrivateCampaignState(channelSlug, flow.campaign.slug, state);

			answeredByCid = nextAnswered;
			visibilityByCid = nextVis;

			if (currentVisibility === 'public' || wasPublicOnRelay) {
				const res = await araliyaService
					.getChannelResults(channelSlug, cid)
					.catch(() => null);
				if (res) {
					resultsByCid = { ...resultsByCid, [cid]: res };
				}
			}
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

	function openResult() {
		finished = true;
	}
</script>

<div class="space-y-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<button
			type="button"
			onclick={onBack}
			class="cursor-pointer text-sm font-medium text-muted-foreground transition hover:text-foreground"
		>
			← Back to channel
		</button>
		<div class="flex items-center gap-3">
			{#if !finished && hasScoringResult}
				<button
					type="button"
					onclick={openResult}
					class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/20"
				>
					<BarChart3 class="h-3.5 w-3.5" />
					View Result
				</button>
			{/if}
			{#if !finished && totalSteps > 0}
				<span class="font-mono text-xs text-muted-foreground">
					Step {stepIndex + 1} of {totalSteps}
				</span>
			{/if}
		</div>
	</div>

	<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="min-w-0 flex-1">
				<h1 class="text-xl font-bold tracking-tight text-foreground">{flow.campaign.title}</h1>
				{#if introHtml && stepIndex === 0 && !finished}
					<div class="mt-2">{@html introHtml}</div>
				{/if}
			</div>

			{#if allowToggle}
				<div class="flex shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary/40 p-1 text-xs">
					<button
						type="button"
						disabled={savingDefault}
						onclick={() => setDefaultVisibility('private')}
						class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 font-medium transition {defaultVisibility === 'private'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'}"
						title="New answers default to encrypted private storage"
					>
						<Lock class="h-3 w-3" />
						Private
					</button>
					<button
						type="button"
						disabled={savingDefault}
						onclick={() => setDefaultVisibility('public')}
						class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 font-medium transition {defaultVisibility === 'public'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'}"
						title="New answers default to public channel tallies"
					>
						<Globe class="h-3 w-3" />
						Public
					</button>
				</div>
			{/if}
		</div>

		{#if totalSteps > 0}
			<div class="mt-4 flex items-center justify-between text-xs text-muted-foreground">
				<span>Answered {answeredCount} of {totalSteps}</span>
				<span class="font-mono">
					Default: {defaultVisibility === 'private' ? 'Encrypted Private' : 'Public'}
				</span>
			</div>
			<div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
				<div
					class="h-full rounded-full bg-primary transition-all duration-300"
					style={`width: ${finished ? 100 : Math.round(((stepIndex + 1) / totalSteps) * 100)}%`}
				></div>
			</div>
		{/if}
	</div>

	{#if finished}
		{#if config?.scoring && config?.resultMarkdown}
			<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
				{#if hasScoringResult && resultHtml}
					<div class="space-y-2">{@html resultHtml}</div>
				{:else}
					<div class="py-4 text-center">
						<h2 class="text-lg font-semibold text-foreground">No scored statements answered yet</h2>
						<p class="mt-2 text-sm text-muted-foreground">
							Answer at least one statement to calculate your position and render your result.
						</p>
					</div>
				{/if}

				<div class="mt-6 flex flex-wrap justify-center gap-3 border-t border-border/60 pt-5">
					<button
						type="button"
						onclick={goPrev}
						class="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
					>
						Review answers
					</button>
					<button
						type="button"
						onclick={onBack}
						class="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
					>
						Done
					</button>
				</div>
			</div>
		{:else}
			<div class="rounded-xl border border-border bg-card p-6 text-center shadow-sm">
				<h2 class="text-lg font-semibold text-foreground">Campaign complete</h2>
				<p class="mt-2 text-sm text-muted-foreground">
					You answered {answeredCount} of {totalSteps} questions in this campaign.
				</p>
				<div class="mt-5 flex justify-center gap-3">
					<button
						type="button"
						onclick={goPrev}
						class="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
					>
						Review answers
					</button>
					<button
						type="button"
						onclick={onBack}
						class="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
					>
						Done
					</button>
				</div>
			</div>
		{/if}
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
				{#if currentSavedVisibility}
					<span
						class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium {currentSavedVisibility === 'public'
							? 'bg-primary/15 text-primary'
							: 'bg-muted text-foreground'}"
					>
						{#if currentSavedVisibility === 'public'}
							<Globe class="h-3 w-3" />
							Saved Public
						{:else}
							<Lock class="h-3 w-3" />
							Saved Private
						{/if}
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
					{@const showTally =
						Boolean(currentSavedLeaves.length) &&
						Boolean(publicOnRelayByCid[currentQuestion.cid]) &&
						Boolean(currentResult)}
					<button
						type="button"
						onclick={() => toggleLeaf(opt.leafHex)}
						class="relative flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-lg border px-4 py-3 text-left text-sm transition {isSelected
							? 'border-primary bg-primary/10 text-foreground'
							: 'border-border bg-background text-foreground hover:border-primary/40'}"
					>
						{#if showTally}
							<span
								class="pointer-events-none absolute inset-y-0 left-0 bg-primary/10 transition-all"
								style={`width: ${pct}%`}
							></span>
						{/if}
						<span class="relative z-10 font-medium">{opt.text}</span>
						{#if showTally}
							<span class="relative z-10 font-mono text-xs text-muted-foreground">
								{count} ({pct}%)
							</span>
						{/if}
					</button>
				{/each}
			</div>

			{#if allowToggle}
				<div class="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs">
					<span class="inline-flex items-center gap-1.5 text-muted-foreground">
						{#if currentVisibility === 'private'}
							<Lock class="h-3.5 w-3.5 text-foreground" />
							Encrypted in your private space (hidden from relay tallies)
						{:else}
							<Globe class="h-3.5 w-3.5 text-primary" />
							Publicly signed on this channel & included in community tallies
						{/if}
					</span>
					<button
						type="button"
						onclick={() =>
							(currentVisibility = currentVisibility === 'private' ? 'public' : 'private')}
						class="cursor-pointer font-semibold text-primary hover:underline"
					>
						Switch to {currentVisibility === 'private' ? 'Public' : 'Private'}
					</button>
				</div>
			{/if}

			{#if !canSubmit}
				<p class="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
					{#if sessionStore.isPendingVouch}
						Read-only while waiting for your vouch approval.
					{:else}
						Sign in or unlock your vault to save answers.
					{/if}
				</p>
			{/if}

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
					class="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-40"
				>
					Previous
				</button>

				<div class="flex flex-wrap items-center gap-2">
					{#if !currentStep.required}
						<button
							type="button"
							onclick={goNext}
							class="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
						>
							Skip
						</button>
					{/if}
					<button
						type="button"
						onclick={submitCurrent}
						disabled={submitting || !canSubmit || selectedLeaves.length === 0}
						class="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
					>
						{#if submitting}
							Saving...
						{:else if hasVisibilityChanged}
							Update visibility
						{:else if currentSavedLeaves.length}
							Update answer
						{:else}
							Save answer
						{/if}
					</button>
					<button
						type="button"
						onclick={goNext}
						disabled={currentStep.required && !currentSavedLeaves.length}
						class="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-40"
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
