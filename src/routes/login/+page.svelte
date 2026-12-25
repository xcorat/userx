<script lang="ts">
	import { goto } from '$app/navigation';
	import { getDefaultRouteForSession } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';
	import AuthPageShell from '$lib/components/auth/AuthPageShell.svelte';
	import FederatedAuthFlow from '$lib/components/auth/FederatedAuthFlow.svelte';
	import { toast } from 'svelte-sonner';
	import {
		ArrowRight,
		Building2,
		KeyRound,
		Lock,
		ShieldCheck,
		Sprout
	} from 'lucide-svelte';

	type LoginTab = 'federated' | 'p2p';

	let federatedAvailable = $derived(sessionStore.isFederatedAvailable);
	let activeTab = $state<LoginTab | null>(null);
	let effectiveTab = $derived<LoginTab>(
		activeTab ?? (federatedAvailable ? 'federated' : 'p2p')
	);

	let keyInput = $state('');

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		if (sessionStore.isLoggedIn) {
			goto(getDefaultRouteForSession(sessionStore), { replaceState: true });
		}
	});

	async function handlePasteUnlock(event: SubmitEvent) {
		event.preventDefault();
		try {
			await sessionStore.unlockWithKeyInput(keyInput);
			keyInput = '';
			toast.success('Unlocked for this browser tab session');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to unlock with key');
		}
	}
</script>

<AuthPageShell unlockLabel="Join" onUnlock={() => sessionStore.startFreshOnboarding()}>
	{#if !sessionStore.isLoggedIn}
		<div class="mx-auto w-full max-w-lg space-y-4">
			<div class="text-center">
				<h1 class="font-serif-hero text-3xl font-semibold text-foreground">
					Sign In
				</h1>
				<p class="mt-1 text-sm text-muted-foreground">
					Choose how you access your Araliya identity.
				</p>
			</div>

			<!-- Sign-In Method Tabs -->
			<div class="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-card/85 p-1.5 shadow-sm backdrop-blur-sm">
				<button
					type="button"
					disabled={!federatedAvailable}
					onclick={() => (activeTab = 'federated')}
					class={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
						!federatedAvailable
							? 'cursor-not-allowed text-muted-foreground opacity-50 grayscale'
							: effectiveTab === 'federated'
								? 'cursor-pointer bg-[#0d1b36] text-[#e8f0ff] shadow-sm'
								: 'cursor-pointer text-muted-foreground hover:text-foreground'
					}`}
				>
					{#if !federatedAvailable}
						<Lock class="h-3.5 w-3.5" />
					{:else}
						<Building2 class="h-3.5 w-3.5 text-[#60a5fa]" />
					{/if}
					<span>Federated Sign-In</span>
				</button>

				<button
					type="button"
					onclick={() => (activeTab = 'p2p')}
					class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
						effectiveTab === 'p2p'
							? 'bg-[#0e261d] text-[#ecfdf5] shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<KeyRound class="h-3.5 w-3.5 text-[#34d399]" />
					<span>Classic P2P Key</span>
				</button>
			</div>

			{#if effectiveTab === 'federated' && federatedAvailable}
				<FederatedAuthFlow
					initialMode="login"
					embedded={true}
					onSwitchToP2p={() => (activeTab = 'p2p')}
				/>
			{:else}
				<div class="rounded-3xl border border-[#2c6b52] bg-[#0e261d] p-6 text-[#ecfdf5] shadow-2xl shadow-black/25 sm:p-7">
					<div class="mb-4 flex items-center justify-between gap-2">
						<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3a8768]/60 bg-[#163a2c] px-2.5 py-1 font-mono text-[11px] text-[#6ee7b7]">
							<Sprout class="h-3 w-3" />
							Classic P2P · Session Only
						</span>
					</div>

					<h2 class="font-serif-hero text-2xl font-semibold text-[#f3fff9]">
						Unlock With Private Key
					</h2>
					<p class="mt-1.5 text-xs leading-relaxed text-[#bce6d4]">
						Paste your <span class="font-mono text-[#a7f3d0]">araliya-recovery:v1:...</span> token or base64 Ed25519 key to unlock in this browser tab. Nothing is saved to <span class="font-mono text-[#a7f3d0]">localStorage</span>.
					</p>

					{#if !federatedAvailable}
						<p class="mt-3 rounded-xl border border-[#245944] bg-[#0a1c15] px-3 py-2 text-[11px] text-[#a7f3d0]/85">
							Federated sign-in is not enabled on this relay. Use your Classic P2P recovery key below.
						</p>
					{/if}

					<form onsubmit={handlePasteUnlock} class="mt-5 space-y-4">
						<div class="space-y-1.5">
							<label for="recovery-key-input" class="block text-xs font-medium text-[#d6f5e8]">
								Private or Recovery Key
							</label>
							<input
								id="recovery-key-input"
								type="password"
								bind:value={keyInput}
								placeholder="araliya-recovery:v1:... or base64 key"
								autocapitalize="none"
								autocomplete="off"
								required
								class="w-full rounded-xl border border-[#2c6b52] bg-[#0a1c15] px-4 py-3 font-mono text-xs text-[#ecfdf5] placeholder:text-[#a7f3d0]/40 focus:border-[#34d399] focus:outline-none"
							/>
						</div>

						<button
							type="submit"
							disabled={sessionStore.isAuthenticating}
							class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10b981] py-3.5 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399] disabled:opacity-50"
						>
							<ShieldCheck class="h-4 w-4" />
							<span>
								{sessionStore.isAuthenticating ? 'Connecting…' : 'Unlock for This Session'}
							</span>
						</button>
					</form>
				</div>
			{/if}

			<div class="pt-1 text-center">
				<button
					type="button"
					onclick={() => {
						sessionStore.setOnboardingStep('keypair', { navigate: false });
						void goto('/signup');
					}}
					class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
				>
					<Sprout class="h-3.5 w-3.5" />
					New to Araliya? Join
					<ArrowRight class="h-3.5 w-3.5" />
				</button>
			</div>
		</div>
	{/if}
</AuthPageShell>
