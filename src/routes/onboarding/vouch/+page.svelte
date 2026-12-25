<script lang="ts">
	import { onMount } from 'svelte';
	import { araliyaService, pubkeyToHex } from '$lib/services/araliya.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { VouchCertInfo, VouchInspection } from '$lib/types';
	import VouchReadyCard from './VouchReadyCard.svelte';
	import VouchPendingCard from './VouchPendingCard.svelte';
	import VouchManualRequestCard from './VouchManualRequestCard.svelte';
	import { Button } from '$lib/components/ui/button';
	import { toast } from 'svelte-sonner';
	import { ArrowRight } from 'lucide-svelte';

	let isRequestingGenesis = $state(false);
	let isSubmittingRequest = $state(false);
	let isCheckingRelay = $state(false);
	let resolvedVoucherHandle = $state<string | null>(null);
	let resolvedRelayVouch = $state<VouchCertInfo | null>(sessionStore.detectedRelayVouch);
	let mismatchWarning = $state<string | null>(null);
	let requestError = $state<string | null>(null);
	let requestSubmittedForKey = $state<string | null>(null);
	let nowMs = $state(Date.now());

	let relay = $derived(sessionStore.relayStatus);
	let pubkey = $derived(sessionStore.identity?.userPubkey ?? '');
	let stagedToken = $derived(sessionStore.pendingVouchToken);
	let targetVoucherPk = $derived(
		sessionStore.pendingVoucherPubkey ?? sessionStore.pendingVouchRequest?.voucherPubkey ?? null
	);
	let activeRequest = $derived(sessionStore.pendingVouchRequest);

	let hasVouchReady = $derived(Boolean(stagedToken || resolvedRelayVouch));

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
				if (user?.username) return user.username;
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

	async function ensureTargetVoucherRequestSent(voucherPk: string) {
		if (
			!pubkey ||
			!relay?.connected ||
			isSubmittingRequest ||
			requestSubmittedForKey === `${pubkey}:${voucherPk}`
		) {
			return;
		}
		// Already have an active local request targeting this exact voucher?
		if (
			activeRequest &&
			activeRequest.voucherPubkey &&
			pubkeyToHex(activeRequest.voucherPubkey) === pubkeyToHex(voucherPk) &&
			activeRequest.expiresAtMs > Date.now() &&
			activeRequest.reason !== 'declined'
		) {
			requestSubmittedForKey = `${pubkey}:${voucherPk}`;
			if (!resolvedVoucherHandle && activeRequest.voucherHandle) {
				resolvedVoucherHandle = activeRequest.voucherHandle;
			}
			return;
		}

		isSubmittingRequest = true;
		requestError = null;
		try {
			await sessionStore.ensureUnlockedOnRelay();
			const handle = await resolveHandleForPk(voucherPk);
			if (handle) {
				resolvedVoucherHandle = handle;
			}
			await sessionStore.startPendingVouchWindow(voucherPk, handle);
			requestSubmittedForKey = `${pubkey}:${voucherPk}`;
		} catch (err) {
			requestError =
				err instanceof Error ? err.message : 'Could not send vouch request to relay';
		} finally {
			isSubmittingRequest = false;
		}
	}

	async function tryAutoGenesisVouch() {
		if (
			sessionStore.pendingVouchToken ||
			resolvedRelayVouch ||
			sessionStore.pendingVoucherPubkey ||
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
			// Fall back to peer vouch / manual paste flow
		} finally {
			isRequestingGenesis = false;
		}
	}

	onMount(() => {
		const timer = setInterval(() => {
			nowMs = Date.now();
		}, 15_000);

		void (async () => {
			if (stagedToken) {
				if (await inspectAndResolveVoucher(stagedToken)) return;
			}
			const foundOnRelay = await checkRelayForVouch(true);
			if (foundOnRelay) return;

			if (targetVoucherPk) {
				await ensureTargetVoucherRequestSent(targetVoucherPk);
			} else {
				await tryAutoGenesisVouch();
			}
		})();

		return () => clearInterval(timer);
	});

	$effect(() => {
		if (
			!stagedToken &&
			!resolvedRelayVouch &&
			targetVoucherPk &&
			relay?.connected &&
			pubkey &&
			requestSubmittedForKey !== `${pubkey}:${targetVoucherPk}` &&
			!isSubmittingRequest
		) {
			void ensureTargetVoucherRequestSent(targetVoucherPk);
		} else if (
			!stagedToken &&
			!resolvedRelayVouch &&
			!sessionStore.pendingVoucherPubkey &&
			relay?.connected &&
			relay.httpAvailable &&
			relay.genesisMode &&
			pubkey
		) {
			void tryAutoGenesisVouch();
		}
	});

	async function handleApplyVouch(info: VouchInspection) {
		sessionStore.setPendingVouchToken(info.tokenOrJson);
		if (!(await inspectAndResolveVoucher(info.tokenOrJson))) return;
		toast.success('Vouch token staged for registration');
	}

	async function handleContinueWhileWaiting() {
		try {
			if (targetVoucherPk) {
				await ensureTargetVoucherRequestSent(targetVoucherPk);
			} else if (!sessionStore.isPendingVouch) {
				await sessionStore.startPendingVouchWindow(null, null);
			}
			sessionStore.setOnboardingStep('handle');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not start pending vouch window');
		}
	}
</script>

<div class="flex min-h-0 flex-1 flex-col justify-between gap-4">
	<div class="my-auto space-y-5 py-2">
		<div class="space-y-1.5">
			<p class="font-mono text-xs uppercase tracking-widest text-primary">
				Stage 2 · Join araliya-net
			</p>
			<h1 class="font-heading text-2xl font-bold tracking-tight">
				Human Vouch Admission
			</h1>
			<p class="text-xs leading-relaxed text-muted-foreground">
				To keep the commons human without invasive ID checks, an existing member must vouch for you.
			</p>
		</div>

		{#if isRequestingGenesis || isSubmittingRequest}
			<div class="rounded-2xl border border-primary/30 bg-card/85 p-4 text-center text-xs text-muted-foreground">
				{#if isSubmittingRequest}
					Sending 72-hour vouch request to {resolvedVoucherHandle ? `@${resolvedVoucherHandle}` : 'your inviter'}…
				{:else}
					Requesting Genesis relay vouch for your public key…
				{/if}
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
		{:else if targetVoucherPk}
			<VouchPendingCard
				{targetVoucherPk}
				{activeRequest}
				voucherHandle={resolvedVoucherHandle ?? activeRequest?.voucherHandle ?? null}
				{requestError}
				{isCheckingRelay}
				{nowMs}
				onCheckRelay={() => checkRelayForVouch(false)}
				onApplyToken={handleApplyVouch}
			/>
		{:else}
			<VouchManualRequestCard
				{pubkey}
				relayEndpoint={relay?.endpointId}
				{isCheckingRelay}
				onCheckRelay={() => checkRelayForVouch(false)}
				onApplyToken={handleApplyVouch}
			/>
		{/if}
	</div>

	<div class="space-y-2 pb-2">
		{#if hasVouchReady}
			<Button
				onclick={() => sessionStore.setOnboardingStep('handle')}
				size="lg"
				class="h-12 w-full cursor-pointer font-semibold"
			>
				Enter the Network
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else if relay?.admissionPolicy === 'open'}
			<Button
				onclick={() => sessionStore.setOnboardingStep('handle')}
				size="lg"
				class="h-12 w-full cursor-pointer font-semibold"
			>
				Open Relay · Enter the Network
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{:else}
			<Button
				onclick={handleContinueWhileWaiting}
				variant={targetVoucherPk ? 'default' : 'outline'}
				size="lg"
				disabled={isSubmittingRequest}
				class="h-12 w-full cursor-pointer text-xs font-semibold"
			>
				Continue Onboarding While Waiting (72h)
				<ArrowRight class="ml-2 h-4 w-4" />
			</Button>
		{/if}
	</div>
</div>
