<script lang="ts">
	import { onMount } from 'svelte';
	import { araliyaService, pubkeyToHex } from '$lib/services/araliya.service';
	import {
		buildPseudonymousHandle,
		isPseudonymousHandle,
		ledgerStore
	} from '$lib/stores/ledger.svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { DirectoryUser, VouchCertInfo, VouchInspection } from '$lib/types';
	import VouchReadyCard from './VouchReadyCard.svelte';
	import VouchPendingCard from './VouchPendingCard.svelte';
	import VouchManualRequestCard from './VouchManualRequestCard.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { toast } from 'svelte-sonner';
	import { ArrowRight, CheckCircle2, Globe, Lock } from 'lucide-svelte';

	// Section 1: Handle state
	let username = $state(ledgerStore.profile.username.value || sessionStore.prefilledHandle || '');
	let keepPublic = $state(
		ledgerStore.profile.username.value
			? ledgerStore.profile.username.visibility === 'public'
			: true
	);
	let handleError = $state('');

	// Section 2: Vouch state
	let isRequestingGenesis = $state(false);
	let isSubmittingRequest = $state(false);
	let isCheckingRelay = $state(false);
	let isSaving = $state(false);
	let resolvedVoucherHandle = $state<string | null>(null);
	let resolvedRelayVouch = $state<VouchCertInfo | null>(sessionStore.detectedRelayVouch);
	let mismatchWarning = $state<string | null>(null);
	let requestError = $state<string | null>(null);
	let recipientInput = $state('');
	let selectedRecipientPubkey = $state<string | null>(null);
	let selectedRecipientHandle = $state<string | null>(null);
	let recipientError = $state<string | null>(null);
	let isChangingVoucher = $state(false);
	let suggestedMembers = $state<DirectoryUser[]>([]);
	let nowMs = $state(Date.now());

	let relay = $derived(sessionStore.relayStatus);
	let pubkey = $derived(sessionStore.identity?.userPubkey ?? '');
	let cleanedHandle = $derived(username.trim().replace(/^@+/, ''));
	let pseudonymousPreview = $derived(buildPseudonymousHandle(pubkey, 8));
	let stagedToken = $derived(sessionStore.pendingVouchToken);
	let targetVoucherPk = $derived(
		sessionStore.pendingVoucherPubkey ?? sessionStore.pendingVouchRequest?.voucherPubkey ?? null
	);
	let activeRequest = $derived(sessionStore.pendingVouchRequest);

	let hasVouchReady = $derived(Boolean(stagedToken || resolvedRelayVouch));
	let hasActiveTargetedRequest = $derived(
		Boolean(
			activeRequest &&
				activeRequest.voucherPubkey &&
				activeRequest.expiresAtMs > nowMs &&
				activeRequest.reason !== 'declined'
		)
	);
	let hasActiveOpenRequest = $derived(
		Boolean(
			activeRequest &&
				!activeRequest.voucherPubkey &&
				activeRequest.isOpenPool &&
				activeRequest.expiresAtMs > nowMs &&
				activeRequest.reason !== 'declined'
		)
	);
	let hasActivePendingCard = $derived(hasActiveTargetedRequest || hasActiveOpenRequest);

	let displayVoucherHandle = $derived(
		resolvedVoucherHandle ??
			sessionStore.vouchedByHandle ??
			sessionStore.pendingVouchInviter ??
			activeRequest?.voucherHandle ??
			null
	);

	async function resolveHandleForPk(voucherPk: string): Promise<string | null> {
		if (relay?.rootPubkey && pubkeyToHex(voucherPk) === pubkeyToHex(relay.rootPubkey)) {
			return 'araliya';
		}
		if (relay?.connected && araliyaService.hasUnlockedWasmSession()) {
			try {
				const user = await araliyaService.getUserByPubkey(voucherPk);
				if (user?.username && !isPseudonymousHandle(user.username, voucherPk)) {
					return user.username;
				}
			} catch {
				// Keep fallback
			}
		}
		return null;
	}

	async function inspectAndResolveVoucher(token: string): Promise<boolean> {
		mismatchWarning = null;
		const info = await araliyaService.inspectVouchTokenAsync(token);
		if (
			!info.validFormat ||
			info.isValid === false ||
			info.isExpired ||
			!info.subjectPubkey ||
			!pubkey
		) {
			sessionStore.setPendingVouchToken(null);
			return false;
		}

		if (pubkeyToHex(info.subjectPubkey) !== pubkeyToHex(pubkey)) {
			mismatchWarning =
				'Warning: this vouch token targets a different public key than your active identity.';
			sessionStore.setPendingVouchToken(null);
			return false;
		}

		if (info.voucherPubkey) {
			const handle = await resolveHandleForPk(info.voucherPubkey);
			if (handle) {
				resolvedVoucherHandle = handle;
				sessionStore.setVouchedByHandle(handle);
			}
		}
		return true;
	}

	async function checkRelayForVouch(silent = true): Promise<boolean> {
		if (!relay?.connected || !pubkey) return false;
		isCheckingRelay = true;
		try {
			await sessionStore.ensureUnlockedOnRelay();
			const cert = await araliyaService.checkInitialVouch();
			if (cert) {
				resolvedRelayVouch = cert;
				sessionStore.detectedRelayVouch = cert;
				const handle = await resolveHandleForPk(cert.voucherPubkey);
				if (handle) {
					resolvedVoucherHandle = handle;
					sessionStore.setVouchedByHandle(handle);
				}
				if (!silent) {
					toast.success(
						handle
							? `Vouch from @${handle} found on relay!`
							: 'Valid vouch found on relay!'
					);
				}
				return true;
			}
			if (!silent) {
				toast.info('No vouch received yet — still waiting.');
			}
			return false;
		} catch {
			return false;
		} finally {
			isCheckingRelay = false;
		}
	}

	async function tryAutoGenesisVouch() {
		if (
			sessionStore.pendingVouchToken ||
			resolvedRelayVouch ||
			sessionStore.pendingVoucherPubkey ||
			sessionStore.isAdmitted ||
			!relay?.connected ||
			!relay.httpAvailable ||
			!relay.genesisMode ||
			!pubkey ||
			isRequestingGenesis
		) {
			return;
		}
		isRequestingGenesis = true;
		try {
			const token = await araliyaService.requestGenesisVouch(pubkey, relay.baseUrl);
			sessionStore.setPendingVouchToken(token);
			sessionStore.setVouchedByHandle('araliya');
			resolvedVoucherHandle = 'araliya';
		} catch {
			// Fall back to peer vouch request card
		} finally {
			isRequestingGenesis = false;
		}
	}

	async function loadSuggestedMembers() {
		if (!relay?.connected) return;
		try {
			const selfHex = pubkeyToHex(pubkey);
			const page = await araliyaService.listUsers(12);
			suggestedMembers = page.items
				.filter(
					(u) =>
						u.userPubkeyHex &&
						u.username &&
						!isPseudonymousHandle(u.username, u.userPubkeyHex) &&
						pubkeyToHex(u.userPubkeyHex) !== selfHex
				)
				.slice(0, 8);
		} catch {
			// Directory may be unavailable or empty before admission
		}
	}

	async function validateAndCheckHandle(): Promise<string | null> {
		if (cleanedHandle.length < 2) {
			handleError = 'Pick a handle with at least 2 characters.';
			document.getElementById('handle-input')?.focus();
			return null;
		}
		if (cleanedHandle.length > 64) {
			handleError = 'Handle must be 64 characters or fewer.';
			document.getElementById('handle-input')?.focus();
			return null;
		}

		handleError = '';
		if (!sessionStore.isAdmitted && !hasVouchReady && keepPublic && relay?.connected) {
			const existing = await araliyaService
				.lookupDirectoryUserByUsername(cleanedHandle)
				.catch(() => null);
			if (existing && pubkeyToHex(existing.userPubkeyHex) !== pubkeyToHex(pubkey)) {
				handleError = `@${cleanedHandle} is already taken on this relay.`;
				document.getElementById('handle-input')?.focus();
				return null;
			}
		}
		return cleanedHandle;
	}

	async function resolveRecipient(): Promise<{ pubkey: string; handle: string | null } | null> {
		const trimmed = recipientInput.trim();
		if (!trimmed) {
			recipientError = 'Enter a member @handle or public key to request a vouch.';
			return null;
		}

		recipientError = null;
		let candidate: { pubkey: string; handle: string | null } | null = null;

		const matchesSelected =
			selectedRecipientPubkey &&
			(trimmed === selectedRecipientPubkey ||
				(selectedRecipientHandle &&
					trimmed.replace(/^@+/, '').toLowerCase() ===
						selectedRecipientHandle.toLowerCase()));

		if (matchesSelected && selectedRecipientPubkey) {
			candidate = {
				pubkey: selectedRecipientPubkey,
				handle: selectedRecipientHandle
			};
		} else {
			const raw = trimmed.replace(/^ed25519:/i, '');
			const isHexPk = /^[0-9a-fA-F]{64}$/.test(raw);
			const isB64Pk =
				!raw.startsWith('@') &&
				/^[A-Za-z0-9_-]{43}=?$/.test(raw) &&
				pubkeyToHex(raw).length === 64;

			if (isHexPk || isB64Pk) {
				const handle = await resolveHandleForPk(raw);
				candidate = { pubkey: raw, handle };
			} else {
				const cleaned = raw.replace(/^@+/, '');
				if (!cleaned) {
					recipientError = 'Enter a valid member @handle or public key.';
					return null;
				}
				const found = await araliyaService
					.lookupDirectoryUserByUsername(cleaned)
					.catch(() => null);
				if (!found) {
					recipientError = `No public member @${cleaned} found on this relay. Ask them for their public key or invite link.`;
					return null;
				}
				candidate = { pubkey: found.userPubkeyHex, handle: found.username };
			}
		}

		if (pubkey && pubkeyToHex(candidate.pubkey) === pubkeyToHex(pubkey)) {
			recipientError = 'You cannot vouch for yourself — pick another member.';
			return null;
		}

		return candidate;
	}

	function handleSelectMember(member: DirectoryUser) {
		selectedRecipientPubkey = member.userPubkeyHex;
		selectedRecipientHandle = member.username;
		recipientInput = `@${member.username}`;
		recipientError = null;
	}

	async function handleSendVouchRequest(advanceAfter = false) {
		const cleaned = await validateAndCheckHandle();
		if (!cleaned) return;
		const target = await resolveRecipient();
		if (!target) return;

		isSubmittingRequest = true;
		recipientError = null;
		requestError = null;
		try {
			await sessionStore.ensureUnlockedOnRelay();
			await ledgerStore.stageUsernameDraft(cleaned, keepPublic);
			await sessionStore.startPendingVouchWindow(
				target.pubkey,
				target.handle,
				keepPublic ? cleaned : null
			);
			resolvedVoucherHandle = target.handle;
			selectedRecipientPubkey = target.pubkey;
			selectedRecipientHandle = target.handle;
			isChangingVoucher = false;
			toast.success(
				target.handle
					? `Vouch request sent to @${target.handle}`
					: 'Vouch request sent (72h window)'
			);
			if (advanceAfter) {
				await sessionStore.advanceOnboardingStep('details');
			}
		} catch (err) {
			requestError =
				err instanceof Error ? err.message : 'Could not send vouch request to relay';
			toast.error(requestError);
		} finally {
			isSubmittingRequest = false;
		}
	}

	async function handleClaimAndContinue() {
		const cleaned = await validateAndCheckHandle();
		if (!cleaned) return;

		isSaving = true;
		try {
			await sessionStore.ensureUnlockedOnRelay();
			const useSubmittedVouch =
				!sessionStore.pendingVouchToken &&
				Boolean(resolvedRelayVouch ?? sessionStore.detectedRelayVouch);
			const { usedVouch, directoryHandle } = await ledgerStore.saveUsername(
				cleaned,
				keepPublic,
				sessionStore.pendingVouchToken,
				pubkey,
				useSubmittedVouch
			);
			if (usedVouch) {
				sessionStore.markAdmittedAfterRegistration(displayVoucherHandle);
			}
			toast.success(
				keepPublic
					? `Claimed @${cleaned} in your public namespace`
					: `Encrypted @${cleaned} privately (relay alias @${directoryHandle})`
			);
			await sessionStore.advanceOnboardingStep('details');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to claim handle on relay');
		} finally {
			isSaving = false;
		}
	}

	async function handleContinueWhileWaiting() {
		const cleaned = await validateAndCheckHandle();
		if (!cleaned) return;

		isSaving = true;
		try {
			await sessionStore.ensureUnlockedOnRelay().catch(() => {});
			if (activeRequest && (activeRequest.voucherPubkey || activeRequest.isOpenPool)) {
				await sessionStore.syncRequestedHandleToVoucher(keepPublic ? cleaned : null);
				await ledgerStore.stageUsernameDraft(cleaned, keepPublic);
				toast.success(
					keepPublic
						? `@${cleaned} staged locally — will register once vouched`
						: 'Private handle staged locally — waiting for vouch'
				);
			} else if (!sessionStore.isPendingVouch) {
				const createdReq = await sessionStore.startPendingVouchWindow(
					null,
					null,
					keepPublic ? cleaned : null
				);
				await ledgerStore.stageUsernameDraft(cleaned, keepPublic);
				toast.success(
					createdReq.isOpenPool
						? 'Posted to Open Requests — any admitted member can vouch for you'
						: keepPublic
							? `@${cleaned} staged locally — will register once vouched`
							: 'Private handle staged locally — waiting for vouch'
				);
			} else {
				await ledgerStore.stageUsernameDraft(cleaned, keepPublic);
				toast.success(
					keepPublic
						? `@${cleaned} staged locally — will register once vouched`
						: 'Private handle staged locally — waiting for vouch'
				);
			}
			await sessionStore.advanceOnboardingStep('details');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not continue onboarding');
		} finally {
			isSaving = false;
		}
	}

	async function handleApplyVouch(info: VouchInspection) {
		sessionStore.setPendingVouchToken(info.tokenOrJson);
		if (!(await inspectAndResolveVoucher(info.tokenOrJson))) return;
		isChangingVoucher = false;
		toast.success('Vouch token staged for registration');
	}

	onMount(() => {
		const timer = setInterval(() => {
			nowMs = Date.now();
		}, 15_000);

		void (async () => {
			void loadSuggestedMembers();

			if (stagedToken) {
				if (await inspectAndResolveVoucher(stagedToken)) return;
			}
			const foundOnRelay = await checkRelayForVouch(true);
			if (foundOnRelay) return;

			if (!sessionStore.isAdmitted) {
				if (targetVoucherPk) {
					const handle =
						(await resolveHandleForPk(targetVoucherPk)) ??
						sessionStore.pendingVouchInviter ??
						activeRequest?.voucherHandle ??
						null;
					if (handle) {
						resolvedVoucherHandle = handle;
					}
					if (!hasActiveTargetedRequest && !recipientInput.trim()) {
						selectedRecipientPubkey = targetVoucherPk;
						selectedRecipientHandle = handle;
						recipientInput = handle ? `@${handle}` : targetVoucherPk;
					}
				} else {
					await tryAutoGenesisVouch();
				}
			}
		})();

		return () => clearInterval(timer);
	});
</script>

<div class="flex min-h-0 flex-1 flex-col justify-between gap-4">
	<div class="my-auto space-y-5 py-2">
		<div class="space-y-1.5">
			<p class="font-mono text-xs uppercase tracking-widest text-primary">
				Stage 2 · Identity &amp; Vouch
			</p>
			<h1 class="font-heading text-2xl font-bold tracking-tight">
				Handle &amp; Human Vouch
			</h1>
			<p class="text-xs leading-relaxed text-muted-foreground">
				Pick your handle first, then send a vouch card to an existing member to join araliya-net.
			</p>
		</div>

		<!-- 1. Pick Your Handle -->
		<section class="space-y-3 rounded-2xl border border-border/80 bg-card/85 p-4">
			<div class="space-y-1.5">
				<Label for="handle-input" class="text-xs font-semibold text-foreground">
					1. Pick Your Handle
				</Label>
				<div class="relative">
					<span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-base text-muted-foreground">
						@
					</span>
					<Input
						id="handle-input"
						bind:value={username}
						oninput={() => {
							if (handleError) handleError = '';
						}}
						placeholder="alice"
						autocomplete="username"
						autocapitalize="none"
						class="h-11 bg-background/70 pl-8 text-base font-medium"
					/>
				</div>
				{#if handleError}
					<p class="text-xs text-destructive">{handleError}</p>
				{/if}
			</div>

			<div class="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
				<div class="flex items-center gap-2 text-xs">
					{#if keepPublic}
						<span class="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 font-semibold text-primary">
							<Globe class="h-3 w-3" />
							Public
						</span>
					{:else}
						<span class="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-foreground">
							<Lock class="h-3 w-3 text-accent" />
							Private
						</span>
					{/if}
				</div>

				<Button
					type="button"
					size="sm"
					variant="outline"
					onclick={() => (keepPublic = !keepPublic)}
					class="h-7 cursor-pointer text-xs"
				>
					{keepPublic ? 'Make Private' : 'Make Public'}
				</Button>
			</div>

			<p class="text-[11px] leading-relaxed text-muted-foreground">
				{#if keepPublic}
					Public handles are searchable in the Users directory so members can find you.
				{:else}
					Private handles stay encrypted in <span class="font-mono">/private</span> (relay alias <span class="font-mono text-primary">@{pseudonymousPreview}</span>).
				{/if}
			</p>
		</section>

		<!-- 2. Human Vouch -->
		<section class="space-y-2">
			<p class="px-0.5 text-xs font-semibold text-foreground">2. Human Vouch</p>

			{#if sessionStore.isAdmitted}
				<div class="flex items-center gap-2.5 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-xs">
					<CheckCircle2 class="h-5 w-5 shrink-0 text-primary" />
					<p class="text-foreground">
						<span class="font-semibold">Admitted</span> — your identity is vouched{#if displayVoucherHandle} by <span class="font-semibold text-primary">@{displayVoucherHandle}</span>{/if}. Save your handle to continue.
					</p>
				</div>
			{:else if relay?.admissionPolicy === 'open'}
				<div class="flex items-center gap-2.5 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-xs">
					<CheckCircle2 class="h-5 w-5 shrink-0 text-primary" />
					<p class="text-foreground">
						<span class="font-semibold">Open Relay</span> — no vouch required on this relay. Claim your handle to enter.
					</p>
				</div>
			{:else if isRequestingGenesis}
				<div class="rounded-2xl border border-primary/30 bg-card/85 p-4 text-center text-xs text-muted-foreground">
					Requesting Genesis relay vouch for your public key…
				</div>
			{:else if hasVouchReady}
				<VouchReadyCard
					{stagedToken}
					{resolvedRelayVouch}
					{displayVoucherHandle}
					{mismatchWarning}
					onClearToken={() => {
						sessionStore.clearPendingVouch();
						resolvedVoucherHandle = null;
						mismatchWarning = null;
					}}
				/>
			{:else if hasActivePendingCard && activeRequest && !isChangingVoucher}
				<VouchPendingCard
					targetVoucherPk={activeRequest.voucherPubkey}
					isOpenPool={Boolean(activeRequest.isOpenPool)}
					{activeRequest}
					voucherHandle={resolvedVoucherHandle ?? activeRequest.voucherHandle ?? null}
					requestedHandle={keepPublic ? cleanedHandle || null : null}
					{requestError}
					{isCheckingRelay}
					{nowMs}
					onCheckRelay={() => checkRelayForVouch(false)}
					onChangeVoucher={() => {
						isChangingVoucher = true;
						recipientError = null;
						if (!recipientInput.trim() && (resolvedVoucherHandle ?? activeRequest.voucherHandle)) {
							recipientInput = `@${resolvedVoucherHandle ?? activeRequest.voucherHandle}`;
						}
					}}
					onApplyToken={handleApplyVouch}
				/>
			{:else}
				<VouchManualRequestCard
					{pubkey}
					relayEndpoint={relay?.endpointId}
					requestedHandle={keepPublic ? cleanedHandle || null : null}
					bind:recipientInput
					resolvedInviterHandle={selectedRecipientHandle ?? sessionStore.pendingVouchInviter}
					{suggestedMembers}
					{recipientError}
					isSendingRequest={isSubmittingRequest}
					{isCheckingRelay}
					canCancelChange={isChangingVoucher && hasActivePendingCard}
					onSelectMember={handleSelectMember}
					onSendRequest={() => handleSendVouchRequest(false)}
					onCancelChange={() => {
						isChangingVoucher = false;
						recipientError = null;
					}}
					onCheckRelay={() => checkRelayForVouch(false)}
					onApplyToken={handleApplyVouch}
				/>
			{/if}
		</section>
	</div>

	<div class="pb-2">
		{#if sessionStore.isAdmitted}
			<Button
				type="button"
				onclick={handleClaimAndContinue}
				disabled={isSaving}
				size="lg"
				class="h-12 w-full cursor-pointer font-semibold"
			>
				{isSaving ? 'Saving Handle…' : 'Save Handle & Continue'}
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else if relay?.admissionPolicy === 'open' || hasVouchReady}
			<Button
				type="button"
				onclick={handleClaimAndContinue}
				disabled={isSaving}
				size="lg"
				class="h-12 w-full cursor-pointer font-semibold"
			>
				{isSaving ? 'Registering on Relay…' : 'Claim Handle & Continue'}
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else if isRequestingGenesis}
			<Button
				type="button"
				disabled
				size="lg"
				class="h-12 w-full font-semibold"
			>
				Requesting Genesis Vouch…
			</Button>
		{:else if hasActivePendingCard && !isChangingVoucher}
			<Button
				type="button"
				onclick={handleContinueWhileWaiting}
				disabled={isSaving}
				size="lg"
				class="h-12 w-full cursor-pointer text-xs font-semibold"
			>
				{isSaving ? 'Saving…' : 'Continue While Waiting (72h)'}
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else if recipientInput.trim().length > 0}
			<Button
				type="button"
				onclick={() => handleSendVouchRequest(true)}
				disabled={isSubmittingRequest || isSaving}
				size="lg"
				class="h-12 w-full cursor-pointer font-semibold"
			>
				{isSubmittingRequest ? 'Sending Vouch…' : 'Send Vouch & Continue'}
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else}
			<Button
				type="button"
				variant="outline"
				onclick={handleContinueWhileWaiting}
				disabled={isSaving}
				size="lg"
				class="h-12 w-full cursor-pointer text-xs font-semibold"
			>
				{isSaving ? 'Saving…' : 'Continue While Waiting (72h)'}
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{/if}
	</div>
</div>
