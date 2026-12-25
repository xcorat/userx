<script lang="ts">
	import { onMount } from 'svelte';
	import { loadManualRelayOverride } from '$lib/config/genesis.config';
	import { pubkeyToHex } from '$lib/services/araliya.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { toast } from 'svelte-sonner';
	import { Copy, RefreshCw, Settings, Sprout } from 'lucide-svelte';

	interface Props {
		onReplayIntro?: () => void;
		onBackToTools?: () => void;
		onBackToChoice?: () => void;
		isActive?: boolean;
	}

	let {
		onReplayIntro,
		onBackToTools,
		onBackToChoice,
		isActive = true
	}: Props = $props();

	let publicKey = $state('');
	let recoveryKey = $state('');
	let isLoadingKeypair = $state(true);
	let initError = $state<string | null>(null);

	let revealPrivate = $state(false);
	let manualConfirmed = $state(false);

	const initialOverride = loadManualRelayOverride();
	let showRelayConfig = $state(false);
	let relayEndpointInput = $state(initialOverride?.endpointId ?? '');
	let relayUrlsInput = $state(initialOverride?.relayUrls.join(', ') ?? '');
	let rootPubkeyInput = $state(initialOverride?.rootPubkey ?? '');

	let relay = $derived(sessionStore.relayStatus);

	let displayPublicKey = $derived.by(() => {
		if (!publicKey) return 'ed25519:generating…';
		const hex = pubkeyToHex(publicKey);
		if (hex.length >= 32) {
			return `ed25519:${hex.slice(0, 32)}`;
		}
		return `ed25519:${publicKey}`;
	});

	async function loadDraftKeypair(showToastOnErr = false) {
		isLoadingKeypair = true;
		initError = null;
		try {
			const draft = await sessionStore.ensureDraftKeypair();
			publicKey = draft.kp.publicKey;
			recoveryKey = draft.recoveryKey;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to generate Ed25519 keypair';
			initError = msg;
			if (showToastOnErr) {
				toast.error(msg);
			}
		} finally {
			isLoadingKeypair = false;
		}
	}

	onMount(() => {
		void loadDraftKeypair(isActive);
	});

	async function handleRegenerate() {
		if (sessionStore.isLoggedIn) return;
		isLoadingKeypair = true;
		initError = null;
		manualConfirmed = false;
		try {
			const draft = await sessionStore.regenerateDraftKeypair();
			publicKey = draft.kp.publicKey;
			recoveryKey = draft.recoveryKey;
			toast.success('Generated fresh Ed25519 keypair');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to regenerate keypair';
			initError = msg;
			toast.error(msg);
		} finally {
			isLoadingKeypair = false;
		}
	}

	async function copyText(label: string, value: string) {
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			toast.success(`${label} copied to clipboard`);
		} catch {
			toast.error(`Unable to copy ${label}`);
		}
	}

	async function handleSaveRelayOverride() {
		const status = await sessionStore.setManualRelayOverride(
			relayEndpointInput,
			relayUrlsInput,
			rootPubkeyInput
		);
		if (status.connected) {
			showRelayConfig = false;
			toast.success(`Connected via Iroh (${status.endpointId.slice(0, 10)}…)`);
		} else {
			toast.error(status.error ?? 'Failed to reach relay endpoint');
		}
	}

	async function handleResetRelayOverride() {
		relayEndpointInput = '';
		relayUrlsInput = '';
		rootPubkeyInput = '';
		const status = await sessionStore.clearManualRelayOverride();
		if (status.connected) {
			showRelayConfig = false;
			toast.success(
				status.httpAvailable
					? 'Connected via HTTP bootstrap'
					: 'Connected via default Iroh endpoint'
			);
		} else {
			toast.info(status.error ?? 'Cleared manual relay override');
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (isLoadingKeypair) return;
		if (initError || !publicKey) {
			await loadDraftKeypair(true);
			return;
		}

		if (!manualConfirmed) {
			toast.error('Confirm that you saved your Private Key before continuing');
			return;
		}
		try {
			await sessionStore.completeKeypairManually();
			toast.success('Identity unlocked in tab memory (nothing stored in localStorage)');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to initialize session');
		}
	}
</script>

<div class="mx-auto w-full max-w-lg">
	<div class="rounded-3xl border border-[#2c6b52] bg-[#0e261d] p-5 text-[#ecfdf5] shadow-2xl shadow-black/30 backdrop-blur-md sm:p-8">
		<!-- Top Badge & Navigation / Relay Controls -->
		<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
			<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3a8768]/60 bg-[#163a2c] px-2.5 py-1 font-mono text-xs text-[#6ee7b7]">
				<Sprout class="h-3 w-3" />
				Fully User-Owned · Classic P2P
			</span>

			<div class="flex items-center gap-3">
				<button
					type="button"
					onclick={() => (showRelayConfig = !showRelayConfig)}
					title={relay?.connected ? 'Relay Connected — Configure' : 'Relay Offline — Configure'}
					aria-label="Configure Relay Endpoint"
					class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2d6a51] bg-[#0a1c15] px-2.5 py-1 text-xs text-[#a7f3d0] transition hover:border-[#49a37e]"
				>
					<span
						class={`h-1.5 w-1.5 rounded-full ${
							relay?.connected ? 'bg-[#34d399]' : 'bg-[#f87171]'
						}`}
					></span>
					<Settings class="h-3 w-3" />
				</button>

				{#if onBackToChoice}
					<button
						type="button"
						onclick={onBackToChoice}
						class="cursor-pointer text-xs text-[#6ee7b7] transition hover:underline"
					>
						← Choose method
					</button>
				{:else if onBackToTools}
					<button
						type="button"
						onclick={onBackToTools}
						class="cursor-pointer text-xs text-[#6ee7b7] transition hover:underline"
					>
						← Tools
					</button>
				{/if}

				{#if onReplayIntro}
					<button
						type="button"
						onclick={onReplayIntro}
						class="cursor-pointer text-xs text-[#a7f3d0]/75 transition hover:text-[#ecfdf5]"
					>
						↑ Intro
					</button>
				{/if}
			</div>
		</div>

		{#if showRelayConfig}
			<div class="mb-4 space-y-2.5 rounded-2xl border border-[#2d6a51] bg-[#0a1c15] p-3.5 text-xs">
				<div class="flex items-center justify-between">
					<span class="font-medium text-[#6ee7b7]">Direct Iroh Relay Override</span>
					<span class="font-mono text-xs text-[#a7f3d0]/70">
						mode: {relay?.source ?? 'none'}
					</span>
				</div>
				<input
					type="text"
					bind:value={relayEndpointInput}
					placeholder="EndpointId or iroh1: address"
					autocapitalize="none"
					autocomplete="off"
					class="w-full rounded-lg border border-[#2c6b52] bg-[#0e261d] px-3 py-2 font-mono text-xs text-[#ecfdf5] placeholder:text-[#a7f3d0]/45 focus:border-[#34d399] focus:outline-none"
				/>
				<div class="grid grid-cols-2 gap-2">
					<input
						type="text"
						bind:value={relayUrlsInput}
						placeholder="Relay URLs (optional)"
						autocapitalize="none"
						autocomplete="off"
						class="w-full rounded-lg border border-[#2c6b52] bg-[#0e261d] px-3 py-2 font-mono text-xs text-[#ecfdf5] placeholder:text-[#a7f3d0]/45 focus:border-[#34d399] focus:outline-none"
					/>
					<input
						type="text"
						bind:value={rootPubkeyInput}
						placeholder="Root Pubkey (optional)"
						autocapitalize="none"
						autocomplete="off"
						class="w-full rounded-lg border border-[#2c6b52] bg-[#0e261d] px-3 py-2 font-mono text-xs text-[#ecfdf5] placeholder:text-[#a7f3d0]/45 focus:border-[#34d399] focus:outline-none"
					/>
				</div>
				<div class="flex gap-2">
					<button
						type="button"
						onclick={handleSaveRelayOverride}
						disabled={sessionStore.isConnectingRelay}
						class="flex-1 cursor-pointer rounded-lg bg-[#10b981] px-3 py-1.5 text-xs font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-50"
					>
						{sessionStore.isConnectingRelay ? 'Probing Iroh…' : 'Save & Connect'}
					</button>
					<button
						type="button"
						onclick={handleResetRelayOverride}
						disabled={sessionStore.isConnectingRelay}
						class="cursor-pointer rounded-lg border border-[#2c6b52] px-3 py-1.5 text-xs text-[#d6f5e8] transition hover:bg-[#163a2c]"
					>
						Reset
					</button>
				</div>
			</div>
		{/if}

		<h2 class="font-serif-hero text-2xl font-semibold text-[#f3fff9] sm:text-3xl">
			Your Lock &amp; Key
		</h2>
		<p class="mt-2 text-sm leading-relaxed text-[#bce6d4]">
			Your identity is an Ed25519 keypair generated locally. Your
			<span class="font-medium text-[#6ee7b7]">public key</span> is your address; your
			<span class="font-medium text-[#fcd34d]">private recovery key</span> unlocks and signs your data.
		</p>

		{#if initError}
			<div class="mt-4 flex items-center justify-between gap-2 rounded-xl border border-red-400/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
				<span class="truncate">{initError}</span>
				<button
					type="button"
					onclick={() => loadDraftKeypair(true)}
					class="shrink-0 cursor-pointer font-semibold text-[#6ee7b7] hover:underline"
				>
					Retry
				</button>
			</div>
		{/if}

		<!-- Generated Keypair Preview -->
		<div class="mt-5 space-y-3">
			<div class="rounded-2xl border border-[#2a624b] bg-[#0a1c15] p-3.5">
				<div class="mb-1 flex items-center justify-between text-xs text-[#a7f3d0]/80">
					<span>Public Key (Identity)</span>
					<div class="flex items-center gap-3">
						{#if !sessionStore.isLoggedIn}
							<button
								type="button"
								onclick={handleRegenerate}
								disabled={isLoadingKeypair}
								aria-label="Generate new keypair"
								title="Generate new keypair"
								class="inline-flex cursor-pointer items-center gap-1 text-[#a7f3d0]/75 hover:text-[#ecfdf5]"
							>
								<RefreshCw class={`h-3 w-3 ${isLoadingKeypair ? 'animate-spin' : ''}`} />
							</button>
						{/if}
						<button
							type="button"
							onclick={() => copyText('Public key', publicKey)}
							disabled={!publicKey}
							class="cursor-pointer font-medium text-[#6ee7b7] hover:underline disabled:opacity-40"
						>
							Copy
						</button>
					</div>
				</div>
				<code class="block truncate font-mono text-xs text-[#6ee7b7]" title={publicKey}>
					{displayPublicKey}
				</code>
			</div>

			<div class="rounded-2xl border border-[#b45309]/60 bg-[#0a1c15] p-3.5">
				<div class="mb-1 flex items-center justify-between text-xs text-[#fde68a]/85">
					<span>Private Recovery Key (Save this safely)</span>
					<div class="flex items-center gap-3">
						<button
							type="button"
							onclick={() => (revealPrivate = !revealPrivate)}
							class="cursor-pointer font-medium text-[#fde68a]/80 hover:text-[#fef3c7]"
						>
							{revealPrivate ? 'Hide' : 'Reveal'}
						</button>
						<button
							type="button"
							onclick={() => {
								revealPrivate = true;
								void copyText('Private key', recoveryKey);
							}}
							disabled={!recoveryKey}
							class="inline-flex cursor-pointer items-center gap-1 font-medium text-[#fcd34d] hover:underline disabled:opacity-40"
						>
							<Copy class="h-3 w-3" />
							Copy
						</button>
					</div>
				</div>
				<code
					class="block break-all font-mono text-xs text-[#fcd34d]"
					title={revealPrivate ? recoveryKey : ''}
				>
					{#if isLoadingKeypair}
						Generating…
					{:else if revealPrivate}
						{recoveryKey}
					{:else}
						••••••••••••••••••••••••••••••••••••••••
					{/if}
				</code>
			</div>
		</div>

		<!-- Manual Key Custody Confirmation -->
		<form onsubmit={handleSubmit} class="mt-5 space-y-4">
			<div class="space-y-3 rounded-2xl border border-[#2c6b52] bg-[#0a1c15]/80 p-3.5 text-xs">
				<p class="leading-relaxed text-[#d6f5e8]">
					Your private key stays in active tab memory only and is never stored in <span class="font-mono text-[#a7f3d0]">localStorage</span>. Copy it to a password manager or offline backup and paste it whenever you open a new session.
				</p>

				<label class="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#2c6b52] bg-[#0e261d] p-2.5 text-xs">
					<input
						type="checkbox"
						bind:checked={manualConfirmed}
						class="mt-0.5 h-4 w-4 shrink-0 accent-[#10b981]"
					/>
					<span class="text-[#ecfdf5]">
						I saved my Private Key somewhere safe — I will paste it each session
					</span>
				</label>
			</div>

			<button
				type="submit"
				disabled={isLoadingKeypair || sessionStore.isAuthenticating || !manualConfirmed}
				class="w-full cursor-pointer rounded-xl bg-[#10b981] py-3.5 text-sm font-semibold text-[#052e16] shadow-lg shadow-black/25 transition hover:bg-[#34d399] disabled:cursor-not-allowed disabled:opacity-50"
			>
				{sessionStore.isAuthenticating ? 'Preparing Session…' : 'Continue to Vouch →'}
			</button>
		</form>

		<p class="mt-4 text-center text-xs text-[#a7f3d0]/70">
			Human vouch admission comes next — your key stays 100% yours.
		</p>
	</div>
</div>
