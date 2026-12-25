<script lang="ts">
	import { loadManualRelayOverride } from '$lib/config/genesis.config';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { toast } from 'svelte-sonner';
	import {
		ArrowRight,
		Building2,
		Check,
		KeyRound,
		Lock,
		Settings,
		ShieldCheck,
		Sprout
	} from 'lucide-svelte';

	interface Props {
		onBackToTools?: () => void;
		onReplayIntro?: () => void;
		onSelectFederated: () => void;
		onSelectP2p: () => void;
		onGoLogin: () => void;
	}

	let {
		onBackToTools,
		onReplayIntro,
		onSelectFederated,
		onSelectP2p,
		onGoLogin
	}: Props = $props();

	const initialOverride = loadManualRelayOverride();
	let showRelayConfig = $state(false);
	let relayEndpointInput = $state(initialOverride?.endpointId ?? '');
	let relayUrlsInput = $state(initialOverride?.relayUrls.join(', ') ?? '');
	let rootPubkeyInput = $state(initialOverride?.rootPubkey ?? '');

	let relay = $derived(sessionStore.relayStatus);
	let federatedAvailable = $derived(
		Boolean(relay?.connected && relay.httpAvailable && relay.baseUrl && relay.accounts?.enabled)
	);

	let federatedUnavailableReason = $derived.by(() => {
		if (!relay?.connected) return 'Relay offline';
		if (!relay.httpAvailable || !relay.baseUrl) return 'Relay HTTP unavailable';
		return 'Not enabled on this relay';
	});

	let enabledMethodLabels = $derived.by(() => {
		const methods = new Set(relay?.accounts?.authMethods ?? []);
		const labels: string[] = [];
		if (methods.has('passkey_prf') || methods.has('passkey')) labels.push('Passkey');
		if (methods.has('opaque_password')) labels.push('Password');
		if (methods.has('email_magic_link')) labels.push('Email Link');
		if (methods.has('google')) labels.push('Google');
		if (methods.has('facebook')) labels.push('Facebook');
		if (methods.has('x')) labels.push('X');
		return labels;
	});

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
</script>

<div class="mx-auto w-full max-w-4xl">
	<!-- Top Controls Bar -->
	<div class="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
		<span class="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-card/85 px-3 py-1 font-mono text-xs text-primary backdrop-blur-sm">
			<span class="h-1.5 w-1.5 rounded-full bg-primary"></span>
			Choose Sign-In Method
		</span>

		<div class="flex items-center gap-3">
			<button
				type="button"
				onclick={() => (showRelayConfig = !showRelayConfig)}
				title={relay?.connected ? 'Relay Connected — Configure' : 'Relay Offline — Configure'}
				aria-label="Configure Relay Endpoint"
				class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card/85 px-2.5 py-1 text-xs text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
			>
				<span
					class={`h-1.5 w-1.5 rounded-full ${
						relay?.connected ? 'bg-primary' : 'bg-destructive'
					}`}
				></span>
				<span class="hidden font-mono text-[11px] sm:inline">
					{relay?.connected ? 'Relay' : 'Offline'}
				</span>
				<Settings class="h-3 w-3" />
			</button>

			{#if onBackToTools}
				<button
					type="button"
					onclick={onBackToTools}
					class="cursor-pointer text-xs text-primary transition hover:underline"
				>
					← Tools
				</button>
			{/if}

			{#if onReplayIntro}
				<button
					type="button"
					onclick={onReplayIntro}
					class="cursor-pointer text-xs text-muted-foreground transition hover:text-foreground"
				>
					↑ Replay intro
				</button>
			{/if}
		</div>
	</div>

	{#if showRelayConfig}
		<div class="mb-4 space-y-2.5 rounded-2xl border border-primary/25 bg-card/95 p-4 text-xs shadow-lg backdrop-blur-md">
			<div class="flex items-center justify-between">
				<span class="font-medium text-primary">Direct Iroh Relay Override</span>
				<span class="font-mono text-xs text-muted-foreground">
					mode: {relay?.source ?? 'none'}
				</span>
			</div>
			<input
				type="text"
				bind:value={relayEndpointInput}
				placeholder="EndpointId or iroh1: address"
				autocapitalize="none"
				autocomplete="off"
				class="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
			/>
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
				<input
					type="text"
					bind:value={relayUrlsInput}
					placeholder="Relay URLs (optional)"
					autocapitalize="none"
					autocomplete="off"
					class="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
				/>
				<input
					type="text"
					bind:value={rootPubkeyInput}
					placeholder="Root Pubkey (optional)"
					autocapitalize="none"
					autocomplete="off"
					class="w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
				/>
			</div>
			<div class="flex gap-2">
				<button
					type="button"
					onclick={handleSaveRelayOverride}
					disabled={sessionStore.isConnectingRelay}
					class="flex-1 cursor-pointer rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
				>
					{sessionStore.isConnectingRelay ? 'Probing Iroh…' : 'Save & Connect'}
				</button>
				<button
					type="button"
					onclick={handleResetRelayOverride}
					disabled={sessionStore.isConnectingRelay}
					class="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs text-foreground/80 transition hover:bg-secondary/70"
				>
					Reset
				</button>
			</div>
		</div>
	{/if}

	<!-- Heading -->
	<div class="mb-6 text-center">
		<h1 class="font-serif-hero text-[clamp(1.85rem,4.6vw,2.75rem)] leading-tight font-semibold text-foreground">
			How would you like to join?
		</h1>
		<p class="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
			Pick how you want to create and hold your cryptographic key. Human vouching comes right after either option.
		</p>
	</div>

	<!-- Side-by-Side Choice Cards -->
	<div class="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
		<!-- LEFT CARD: Dark Blue — Federated Sign-In (Centralized / Old Way) -->
		<section
			aria-label="Federated Sign-In"
			class={`relative flex flex-col justify-between rounded-3xl border border-[#2b4d8c] bg-[#0d1b36] p-6 text-[#e8f0ff] shadow-xl shadow-black/25 transition sm:p-7 ${
				federatedAvailable
					? 'hover:border-[#5385e0] hover:shadow-[#0d1b36]/40'
					: 'cursor-not-allowed opacity-55 grayscale'
			}`}
		>
			<div>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3b69b8]/60 bg-[#172e59] px-2.5 py-1 font-mono text-[11px] font-medium text-[#93c5fd]">
						<Building2 class="h-3 w-3" />
						Centralized · Old Way
					</span>

					{#if !federatedAvailable}
						<span class="inline-flex items-center gap-1 rounded-full border border-[#4b6085] bg-[#1e293b] px-2.5 py-0.5 font-mono text-[11px] text-[#cbd5e1]">
							<Lock class="h-3 w-3" />
							{federatedUnavailableReason}
						</span>
					{/if}
				</div>

				<h2 class="mt-4 font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
					Federated Sign-In
				</h2>
				<p class="mt-2 text-sm leading-relaxed text-[#b8cceb]">
					Sign in with familiar options backed by an account provider on this relay. Your vault stays encrypted end-to-end, though access relies on the relay&apos;s account service.
				</p>

				<ul class="mt-5 space-y-2.5 text-xs text-[#d1e1fb]">
					<li class="flex items-start gap-2">
						<ShieldCheck class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
						<span>Passkeys, OPAQUE passwords, email links, or social sign-in</span>
					</li>
					<li class="flex items-start gap-2">
						<Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
						<span>Non-custodial encrypted vault — relay never sees your private key</span>
					</li>
					<li class="flex items-start gap-2">
						<Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#60a5fa]" />
						<span>Easy cross-device sign-in without pasting keys every time</span>
					</li>
				</ul>

				{#if federatedAvailable && enabledMethodLabels.length > 0}
					<div class="mt-5 flex flex-wrap gap-1.5">
						{#each enabledMethodLabels as label (label)}
							<span class="rounded-full border border-[#325799] bg-[#13264a] px-2.5 py-0.5 font-mono text-[11px] text-[#bfdbfe]">
								{label}
							</span>
						{/each}
					</div>
				{:else if !federatedAvailable}
					<div class="mt-5 rounded-xl border border-[#384b6e] bg-[#152036] p-3 text-xs text-[#cbd5e1]">
						This relay does not advertise <span class="font-mono">--accounts</span> support. Use Classic P2P instead, or configure an accounts-enabled relay above.
					</div>
				{/if}
			</div>

			<div class="mt-6 pt-2">
				<button
					type="button"
					disabled={!federatedAvailable}
					onclick={onSelectFederated}
					class={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold transition ${
						federatedAvailable
							? 'cursor-pointer bg-[#2563eb] text-white shadow-lg shadow-black/25 hover:bg-[#3b82f6]'
							: 'cursor-not-allowed border border-[#475569] bg-[#1e293b] text-[#94a3b8]'
					}`}
				>
					<span>
						{federatedAvailable
							? 'Continue with Federated Sign-In'
							: 'Federated Sign-In Unavailable'}
					</span>
					{#if federatedAvailable}
						<ArrowRight class="h-4 w-4" />
					{/if}
				</button>
			</div>
		</section>

		<!-- RIGHT CARD: Dark Green — Classic P2P (Fully User-Owned) -->
		<section
			aria-label="Classic P2P Keypair"
			class="relative flex flex-col justify-between rounded-3xl border border-[#2c6b52] bg-[#0e261d] p-6 text-[#ecfdf5] shadow-xl shadow-black/25 transition hover:border-[#49a37e] sm:p-7"
		>
			<div>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3a8768]/60 bg-[#163a2c] px-2.5 py-1 font-mono text-[11px] font-medium text-[#6ee7b7]">
						<Sprout class="h-3 w-3" />
						Fully User-Owned
					</span>

					<span class="rounded-full border border-[#34785d]/50 bg-[#123125] px-2.5 py-0.5 font-mono text-[11px] text-[#a7f3d0]">
						Recommended
					</span>
				</div>

				<h2 class="mt-4 font-serif-hero text-2xl font-semibold text-[#f3fff9]">
					Classic P2P
				</h2>
				<p class="mt-2 text-sm leading-relaxed text-[#bce6d4]">
					Generate your own Ed25519 keypair right here in browser memory. No account provider, no relay password database, and no untrusted <span class="font-mono text-[#a7f3d0]">localStorage</span> vault.
				</p>

				<ul class="mt-5 space-y-2.5 text-xs text-[#d6f5e8]">
					<li class="flex items-start gap-2">
						<KeyRound class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" />
						<span>Pure cryptographic identity generated locally on your device</span>
					</li>
					<li class="flex items-start gap-2">
						<Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" />
						<span>Zero server account lock-in — works on any Araliya relay</span>
					</li>
					<li class="flex items-start gap-2">
						<Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]" />
						<span>Save your recovery key yourself and paste it when you return</span>
					</li>
				</ul>

				<div class="mt-5 rounded-xl border border-[#245944] bg-[#0b1f17] p-3 text-xs text-[#a7f3d0]">
					Nothing secret is stored in <span class="font-mono">localStorage</span>. Keep a backup of your private recovery key in a password manager or offline note.
				</div>
			</div>

			<div class="mt-6 pt-2">
				<button
					type="button"
					onclick={onSelectP2p}
					class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10b981] px-4 py-3.5 text-sm font-semibold text-[#052e16] shadow-lg shadow-black/25 transition hover:bg-[#34d399]"
				>
					<span>Create P2P Keypair</span>
					<ArrowRight class="h-4 w-4" />
				</button>
			</div>
		</section>
	</div>

	<!-- Footer Sign-In Link -->
	<div class="mt-6 text-center text-xs text-muted-foreground">
		Already have an identity?
		<button
			type="button"
			onclick={onGoLogin}
			class="ml-1 cursor-pointer font-semibold text-primary hover:underline"
		>
			Sign in →
		</button>
	</div>
</div>
