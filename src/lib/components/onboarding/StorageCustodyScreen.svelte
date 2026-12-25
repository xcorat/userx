<script lang="ts">
	import { sessionStore } from '$lib/stores/session.svelte';
	import RelayStatusPill from '$lib/components/onboarding/RelayStatusPill.svelte';
	import { Button } from '$lib/components/ui/button';
	import { toast } from 'svelte-sonner';
	import {
		ArrowRight,
		Building2,
		Copy,
		Eye,
		EyeOff,
		KeyRound,
		LockKeyhole,
		Server,
		ShieldAlert,
		Sprout
	} from 'lucide-svelte';

	let isFederated = $derived(sessionStore.custodyMode === 'federated');
	let relay = $derived(sessionStore.relayStatus);

	let revealedRecoveryKey = $state<string | null>(null);
	let isLoadingKey = $state(false);
	let isContinuing = $state(false);

	function formatRelayLabel(): string {
		if (!relay?.connected) return 'local / offline';
		if (relay.endpointId) {
			return relay.endpointId.length > 18
				? `${relay.endpointId.slice(0, 10)}…${relay.endpointId.slice(-6)}`
				: relay.endpointId;
		}
		return relay.baseUrl || 'relay-01.araliya';
	}

	async function loadRecoveryKey(): Promise<string | null> {
		if (revealedRecoveryKey) return revealedRecoveryKey;
		isLoadingKey = true;
		try {
			const payload = await sessionStore.getExportableSecretAndRecovery();
			revealedRecoveryKey = payload.recoveryKey;
			return payload.recoveryKey;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not export recovery key');
			return null;
		} finally {
			isLoadingKey = false;
		}
	}

	async function handleToggleReveal() {
		if (revealedRecoveryKey) {
			revealedRecoveryKey = null;
			return;
		}
		await loadRecoveryKey();
	}

	async function handleCopyRecoveryKey() {
		const key = await loadRecoveryKey();
		if (!key) return;
		try {
			await navigator.clipboard.writeText(key);
			toast.success('Copied offline recovery key');
		} catch {
			toast.error('Could not copy recovery key');
		}
	}

	async function handleContinue() {
		isContinuing = true;
		try {
			revealedRecoveryKey = null;
			await sessionStore.advanceOnboardingStep('details');
		} finally {
			isContinuing = false;
		}
	}
</script>

<div class="flex h-full flex-col justify-between gap-4 overflow-y-auto px-5 py-6">
	<RelayStatusPill
		stepLabel="Step 4 / 8"
		onBack={() => sessionStore.setOnboardingStep('handle')}
	/>

	<div class="my-auto space-y-4 py-2">
		<div class="space-y-1.5">
			<p class="font-mono text-xs uppercase tracking-widest text-primary">
				Stage 3 · Storage &amp; Key Backup
			</p>
			<h1 class="font-heading text-2xl font-bold tracking-tight">
				Where Your Data Lives
			</h1>
		</div>

		<!-- Relay Storage Explainer -->
		<div class="space-y-2 rounded-2xl border border-border/80 bg-card/85 p-3.5 text-xs">
			<div class="flex items-center justify-between gap-2">
				<span class="flex items-center gap-1.5 font-semibold text-foreground">
					<Server class="h-3.5 w-3.5 text-primary" />
					Connected araliya-net Relay
				</span>
				<span class="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">
					{formatRelayLabel()}
				</span>
			</div>
			<p class="text-xs leading-relaxed text-muted-foreground">
				You can run your own relay anytime — soon with granular controls over exactly which data you host.
			</p>
			<div class="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/10 p-2.5 text-xs leading-relaxed text-foreground">
				<LockKeyhole class="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
				<span>
					Your private data is locked on your device (<span class="font-mono">XChaCha20-Poly1305</span>) with keys derived from your Private Key before hitting the relay. Even relay operators cannot read it.
				</span>
			</div>
		</div>

		<!-- Active Key Custody Summary & Offline Recovery Backup -->
		<div
			class={`space-y-3 rounded-2xl border p-4 text-xs ${
				isFederated
					? 'border-[#2b4d8c] bg-[#0d1b36] text-[#e8f0ff]'
					: 'border-[#2c6b52] bg-[#0e261d] text-[#ecfdf5]'
			}`}
		>
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span
					class={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
						isFederated
							? 'border-[#3b69b8]/60 bg-[#172e59] text-[#93c5fd]'
							: 'border-[#3a8768]/60 bg-[#163a2c] text-[#6ee7b7]'
					}`}
				>
					{#if isFederated}
						<Building2 class="h-3 w-3" />
						Federated Non-Custodial Vault
					{:else}
						<Sprout class="h-3 w-3" />
						Classic P2P · Session Only
					{/if}
				</span>
			</div>

			{#if isFederated}
				<p class="leading-relaxed text-[#b8cceb]">
					Your encrypted <span class="font-mono text-[#93c5fd]">MasterVaultV2</span> is stored on the relay so you can sign in across devices. The relay cannot read your private key, and there is <strong>no server escrow</strong>.
				</p>
				<div class="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-950/40 p-2.5 text-amber-100">
					<ShieldAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
					<span>
						Back up your offline recovery key below. If you lose your password or lock your Vault PIN (5 failed attempts), this key is the only way to recover your identity.
					</span>
				</div>
			{:else}
				<p class="leading-relaxed text-[#bce6d4]">
					Your private key lives only in active tab memory and is <strong>never stored in <span class="font-mono">localStorage</span></strong> or on an account server. When you close this tab, you will paste your recovery key to return.
				</p>
			{/if}

			<div
				class={`space-y-2 rounded-xl border p-3 ${
					isFederated
						? 'border-[#2f5394] bg-[#0a152b]'
						: 'border-[#2a624b] bg-[#0a1c15]'
				}`}
			>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="flex items-center gap-1.5 font-semibold">
						<KeyRound class="h-3.5 w-3.5 text-[#fcd34d]" />
						Offline Recovery Key
					</span>
					<div class="flex items-center gap-2">
						<button
							type="button"
							onclick={handleToggleReveal}
							disabled={isLoadingKey}
							class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] hover:bg-white/10 disabled:opacity-50"
						>
							{#if revealedRecoveryKey}
								<EyeOff class="h-3 w-3" />
								Hide
							{:else}
								<Eye class="h-3 w-3" />
								Reveal
							{/if}
						</button>
						<button
							type="button"
							onclick={handleCopyRecoveryKey}
							disabled={isLoadingKey}
							class="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-300/40 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-[#fcd34d] hover:bg-amber-500/25 disabled:opacity-50"
						>
							<Copy class="h-3 w-3" />
							Copy Recovery Key
						</button>
					</div>
				</div>

				<code class="block break-all font-mono text-xs text-[#fcd34d]">
					{#if isLoadingKey}
						Loading…
					{:else if revealedRecoveryKey}
						{revealedRecoveryKey}
					{:else}
						••••••••••••••••••••••••••••••••••••••••
					{/if}
				</code>
			</div>
		</div>
	</div>

	<div class="pb-2">
		<Button
			type="button"
			onclick={handleContinue}
			disabled={isContinuing}
			size="lg"
			class="h-12 w-full cursor-pointer font-semibold"
		>
			{isContinuing ? 'Continuing…' : 'Next'}
			<ArrowRight class="ml-2 h-4 w-4" />
		</Button>
	</div>
</div>
