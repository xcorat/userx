<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		completeOAuthPendingSession,
		extractMagicTokenFromHash,
		parseOAuthCallbackHash,
		verifyMagicLinkToken,
		type OAuthCallbackFragment
	} from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import IntroAmbientSurface from '$lib/components/onboarding/IntroAmbientSurface.svelte';
	import AraliyaBrandHeader from '$lib/components/onboarding/AraliyaBrandHeader.svelte';
	import FederatedAuthScreen from '$lib/components/onboarding/FederatedAuthScreen.svelte';
	import { AlertTriangle, RefreshCw } from 'lucide-svelte';

	let phase = $state<'processing' | 'pending' | 'error'>('processing');
	let errorMessage = $state('');
	let pendingState = $state<PendingFederatedAuthState | null>(null);

	let capturedMagicToken: string | null = null;
	let capturedOAuth: OAuthCallbackFragment | null = null;
	let startedProcessing = false;

	onMount(() => {
		// Capture and clear URL hash tokens immediately before any async work or redirects.
		capturedMagicToken = extractMagicTokenFromHash();
		if (!capturedMagicToken) {
			capturedOAuth = parseOAuthCallbackHash();
		}
	});

	async function processCallback() {
		if (startedProcessing) return;
		startedProcessing = true;

		if (!capturedMagicToken && !capturedOAuth) {
			phase = 'error';
			errorMessage = 'No sign-in callback token was found in the URL.';
			return;
		}

		try {
			const status =
				sessionStore.relayStatus?.connected && sessionStore.relayStatus.httpAvailable
					? sessionStore.relayStatus
					: await sessionStore.refreshRelayStatus();

			const baseUrl = status.baseUrl?.trim();
			if (!status.connected || !status.httpAvailable || !baseUrl) {
				throw new Error('Could not reach the relay accounts endpoint to verify sign-in.');
			}

			if (capturedMagicToken) {
				const res = await verifyMagicLinkToken(baseUrl, capturedMagicToken);
				if (res.secretKey) {
					await sessionStore.completeFederatedAuth(res, {
						email: res.email,
						authMethod: 'email_magic_link'
					});
					return;
				}
				pendingState = {
					mode: res.needsVaultSetup ? 'setup' : 'unlock',
					source: 'magic-link',
					accountId: res.accountId,
					userPubkeyHex: res.userPubkeyHex,
					sessionToken: res.sessionToken,
					email: res.email,
					vault: res.vault ?? null,
					keyslots: res.keyslots ?? []
				};
				phase = 'pending';
				return;
			}

			if (capturedOAuth) {
				if (capturedOAuth.error) {
					throw new Error(capturedOAuth.errorMessage || capturedOAuth.error);
				}
				const res = await completeOAuthPendingSession(baseUrl, capturedOAuth);
				if (res.secretKey) {
					await sessionStore.completeFederatedAuth(res, {
						authMethod: capturedOAuth.provider ?? 'oauth'
					});
					return;
				}
				pendingState = {
					mode: res.needsVaultSetup ? 'setup' : 'unlock',
					source: 'oauth',
					accountId: res.accountId,
					userPubkeyHex: res.userPubkeyHex,
					sessionToken: res.sessionToken,
					provider: capturedOAuth.provider,
					vault: res.vault ?? null,
					keyslots: res.keyslots ?? []
				};
				phase = 'pending';
			}
		} catch (err) {
			phase = 'error';
			errorMessage =
				err instanceof Error ? err.message : 'Sign-in callback verification failed.';
		}
	}

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		void processCallback();
	});
</script>

<div class="relative h-dvh w-full overflow-hidden bg-background text-foreground">
	<IntroAmbientSurface fixed />

	<AraliyaBrandHeader
		unlockLabel="Login"
		onBrandClick={() => goto('/intro/entry')}
		onUnlock={() => sessionStore.openUnlockScreen()}
		onFeed={() => sessionStore.setOnboardingStep('feed')}
	/>

	<div class="relative z-10 flex h-dvh w-full items-start justify-center overflow-y-auto px-4 pt-20 pb-10 sm:items-center">
		{#if phase === 'processing'}
			<div class="flex flex-col items-center justify-center gap-3 rounded-3xl border border-[#2b4d8c] bg-[#0d1b36] px-10 py-12 text-center text-[#e8f0ff] shadow-2xl">
				<RefreshCw class="h-6 w-6 animate-spin text-[#60a5fa]" />
				<p class="font-serif-hero text-xl font-semibold">Completing sign-in…</p>
				<p class="font-mono text-xs text-[#93c5fd]/80">Verifying callback with relay</p>
			</div>
		{:else if phase === 'pending' && pendingState}
			<FederatedAuthScreen
				initialPending={pendingState}
				onBackToChoice={() => goto('/signup')}
				onSwitchToP2p={() => goto('/signup/p2p')}
			/>
		{:else}
			<div class="mx-auto w-full max-w-md space-y-4 rounded-3xl border border-[#2b4d8c] bg-[#0d1b36] p-7 text-[#e8f0ff] shadow-2xl">
				<div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-red-400/40 bg-red-950/50 text-red-200">
					<AlertTriangle class="h-5 w-5" />
				</div>
				<div class="space-y-1.5">
					<h1 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
						Sign-In Could Not Complete
					</h1>
					<p class="text-sm leading-relaxed text-[#b8cceb]">
						{errorMessage}
					</p>
				</div>
				<div class="flex flex-col gap-2 pt-1 sm:flex-row">
					<button
						type="button"
						onclick={() => goto('/signup/federated')}
						class="flex-1 cursor-pointer rounded-xl bg-[#2563eb] py-2.5 text-xs font-semibold text-white hover:bg-[#3b82f6]"
					>
						Back to Federated Sign-In
					</button>
					<button
						type="button"
						onclick={() => goto('/login')}
						class="flex-1 cursor-pointer rounded-xl border border-[#2f5394] bg-[#13264a] py-2.5 text-xs font-semibold text-[#dbeafe] hover:bg-[#193261]"
					>
						Go to Login
					</button>
				</div>
			</div>
		{/if}
	</div>
</div>
