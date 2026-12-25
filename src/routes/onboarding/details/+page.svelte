<script lang="ts">
	import { ledgerStore } from '$lib/stores/ledger.svelte';
	import { onboardingManifestStore } from '$lib/stores/onboarding-manifest.svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import RelayStoragePreview from './RelayStoragePreview.svelte';
	import ThemePicker from '$lib/components/theme/ThemePicker.svelte';
	import PublicLedgerCheckbox from '$lib/components/ui/PublicLedgerCheckbox.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { toast } from 'svelte-sonner';
	import { ArrowRight, Palette } from 'lucide-svelte';

	let realName = $state(ledgerStore.profile.realName.value);
	let realNamePublic = $state(ledgerStore.profile.realName.visibility === 'public');

	let dob = $state(ledgerStore.profile.dateOfBirth.value);
	let dobPublic = $state(ledgerStore.profile.dateOfBirth.visibility === 'public');

	let pronouns = $state(ledgerStore.profile.pronouns.value);
	let pronounsPublic = $state(ledgerStore.profile.pronouns.visibility === 'public');
	let nameField = $derived(onboardingManifestStore.profileField('realName'));
	let dateOfBirthField = $derived(onboardingManifestStore.profileField('dateOfBirth'));
	let pronounsField = $derived(onboardingManifestStore.profileField('pronouns'));

	let showThemePicker = $state(false);
	let isSaving = $state(false);

	const PRONOUN_PRESETS = ['they/them', 'she/her', 'he/him', 'any/all'];

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		isSaving = true;
		try {
			const details = {
				realName,
				realNamePublic,
				dob,
				dobPublic,
				pronouns,
				pronounsPublic
			};
			if (!sessionStore.isAdmitted) {
				await ledgerStore.stageIdentityDetailsDraft(details);
				await sessionStore.advanceOnboardingStep('demo-public');
				return;
			}
			await sessionStore.ensureUnlockedOnRelay();
			await ledgerStore.saveIdentityDetails(details, sessionStore.identity?.userPubkey);
			await sessionStore.advanceOnboardingStep('demo-public');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to save optional details');
		} finally {
			isSaving = false;
		}
	}
</script>

<form onsubmit={handleSubmit} class="flex min-h-0 flex-1 flex-col justify-between gap-3">
	<div class="my-auto space-y-3.5 py-1">
		<div class="space-y-1">
			<p class="font-mono text-xs uppercase tracking-widest text-primary">
				Stage 3 · Profile &amp; Relay Preview
			</p>
			<h1 class="font-heading text-2xl font-bold tracking-tight">
				Optional Details &amp; Look
			</h1>
			<p class="text-sm text-muted-foreground">
				Encrypted in your <span class="font-mono text-foreground">/private</span> namespace by default.
			</p>
		</div>

		<!-- Optional Profile Inputs -->
		<div class="space-y-2.5 rounded-2xl border border-border/80 bg-card/80 p-3.5">
			<div class="space-y-1">
				<div class="flex items-center justify-between gap-2">
					<Label for="detail-name" class="text-xs font-semibold">
						{nameField?.label ?? 'Name'}
						{#if nameField && !nameField.required}
							<span class="font-normal text-muted-foreground">(optional)</span>
						{/if}
					</Label>
					<PublicLedgerCheckbox bind:checked={realNamePublic} compact />
				</div>
				<Input
					id="detail-name"
					bind:value={realName}
					placeholder="Alice"
					class="h-11 bg-background/70 text-sm"
				/>
			</div>

			<div class="space-y-2.5">
				<div class="space-y-1">
					<div class="flex items-center justify-between gap-2">
						<Label for="detail-dob" class="text-xs font-semibold">
							{dateOfBirthField?.label ?? 'Date of Birth'}
						</Label>
						<PublicLedgerCheckbox bind:checked={dobPublic} compact />
					</div>
					<Input
						id="detail-dob"
						type="date"
						bind:value={dob}
						class="h-11 bg-background/70 text-sm"
					/>
				</div>

				<div class="space-y-1">
					<div class="flex items-center justify-between gap-2">
						<Label for="detail-pronouns" class="text-xs font-semibold">
							{pronounsField?.label ?? 'Pronouns'}
						</Label>
						<PublicLedgerCheckbox bind:checked={pronounsPublic} compact />
					</div>
					<Input
						id="detail-pronouns"
						bind:value={pronouns}
						placeholder="they/them"
						class="h-11 bg-background/70 text-sm"
					/>
				</div>
			</div>

			<div class="flex flex-wrap gap-1.5">
				{#each PRONOUN_PRESETS as preset}
					<button
						type="button"
						onclick={() => (pronouns = preset)}
						class={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
							pronouns === preset
								? 'border-primary bg-primary/15 text-foreground'
								: 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
						}`}
					>
						{preset}
					</button>
				{/each}
			</div>
		</div>

		<RelayStoragePreview
			{realName}
			{realNamePublic}
			{dob}
			{dobPublic}
			{pronouns}
			{pronounsPublic}
		/>

		<!-- Theme Selection Row -->
		<div class="space-y-2 rounded-2xl border border-border/80 bg-card/80 p-3">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2 text-xs">
					<Palette class="h-3.5 w-3.5 text-primary" />
					<span class="text-muted-foreground">Selected Theme:</span>
					<span class="font-semibold text-foreground">{themeStore.currentTheme.name}</span>
				</div>
				<Button
					type="button"
					size="sm"
					variant="outline"
					onclick={() => (showThemePicker = !showThemePicker)}
					class="h-7 cursor-pointer text-xs"
				>
					{showThemePicker ? 'Done' : 'Change Theme'}
				</Button>
			</div>

			{#if showThemePicker}
				<div class="border-t border-border/60 pt-2">
					<ThemePicker />
					<p class="text-xs text-muted-foreground">
						Saved strictly locally on this device — never published to the relay.
					</p>
				</div>
			{/if}
		</div>
	</div>

	<div class="pb-2">
		<Button
			type="submit"
			disabled={isSaving}
			size="lg"
			class="h-12 w-full cursor-pointer font-semibold"
		>
			{isSaving ? 'Syncing Encrypted Profile...' : 'Explore Questions'}
			<ArrowRight class="ml-2 h-4 w-4" />
		</Button>
	</div>
</form>
