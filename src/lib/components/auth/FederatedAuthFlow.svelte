<script lang="ts">
	import { untrack } from 'svelte';
	import { getOAuthStartUrl, type OAuthProvider } from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { PendingFederatedAuthState } from '$lib/types';
	import RelayOverridePanel from '$lib/components/relay/RelayOverridePanel.svelte';
	import MethodHubView from './federated/MethodHubView.svelte';
	import PasswordAuthForm from './federated/PasswordAuthForm.svelte';
	import PasskeyAuthForm from './federated/PasskeyAuthForm.svelte';
	import MagicLinkForm from './federated/MagicLinkForm.svelte';
	import VaultSetupView from './federated/VaultSetupView.svelte';
	import VaultUnlockView from './federated/VaultUnlockView.svelte';
	import AccountRecoverForm from './federated/AccountRecoverForm.svelte';
	import type { FedMode, FedView, FederatedCapabilities } from './federated/types';
	import { toast } from 'svelte-sonner';
	import { AlertTriangle, Building2, Lock, Settings, Sprout } from 'lucide-svelte';

	interface Props {
		initialMode?: FedMode;
		initialPending?: PendingFederatedAuthState | null;
		embedded?: boolean;
		onBackToChoice?: () => void;
		onSwitchToP2p?: () => void;
	}

	let {
		initialMode = 'signup',
		initialPending = null,
		embedded = false,
		onBackToChoice,
		onSwitchToP2p
	}: Props = $props();

	let mode = $state<FedMode>(untrack(() => initialMode));
	let pending = $state<PendingFederatedAuthState | null>(untrack(() => initialPending));
	let view = $state<FedView>(
		untrack(() => {
			if (initialPending?.mode === 'setup') return 'vault-setup';
			if (initialPending?.mode === 'unlock') return 'vault-pin-unlock';
			return 'hub';
		})
	);

	let isBusy = $state(false);
	let inlineError = $state<string | null>(null);
	let showRelayConfig = $state(false);

	let relay = $derived(sessionStore.relayStatus);
	let accounts = $derived(relay?.accounts);
	let isAvailable = $derived(sessionStore.isFederatedAvailable);
	let authMethods = $derived(new Set(accounts?.authMethods ?? []));

	let capabilities = $derived<FederatedCapabilities>({
		hasPasskey: authMethods.has('passkey_prf') || authMethods.has('passkey'),
		hasOpaquePassword: authMethods.has('opaque_password'),
		hasMagicLink: authMethods.has('email_magic_link'),
		hasGoogle: authMethods.has('google'),
		hasFacebook: authMethods.has('facebook'),
		hasX: authMethods.has('x')
	});

	let showModeToggle = $derived(
		view === 'hub' || view === 'password' || view === 'passkey' || view === 'magic-link'
	);

	function switchView(next: FedView) {
		inlineError = null;
		view = next;
	}

	function switchMode(next: FedMode) {
		mode = next;
		inlineError = null;
	}

	function requireRelayBaseUrl(): string {
		const baseUrl = relay?.baseUrl?.trim();
		if (!relay?.connected || !relay.httpAvailable || !baseUrl || !accounts?.enabled) {
			throw new Error('Federated accounts are not enabled on the connected relay.');
		}
		return baseUrl;
	}

	function handleOAuthStart(provider: OAuthProvider) {
		inlineError = null;
		try {
			const baseUrl = requireRelayBaseUrl();
			const callbackUrl = `${window.location.origin}/auth/callback`;
			window.location.href = getOAuthStartUrl(baseUrl, provider, callbackUrl);
		} catch (err) {
			const msg = err instanceof Error ? err.message : `Unable to start ${provider} sign-in`;
			inlineError = msg;
			toast.error(msg);
		}
	}

	function handlePending(state: PendingFederatedAuthState, nextView: FedView) {
		pending = state;
		switchView(nextView);
	}
</script>

<div class={embedded ? 'w-full' : 'mx-auto w-full max-w-lg'}>
	<div class="rounded-3xl border border-[#2b4d8c] bg-[#0d1b36] p-5 text-[#e8f0ff] shadow-2xl shadow-black/30 backdrop-blur-md sm:p-7">
		{#if !embedded}
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2">
				<span class="inline-flex items-center gap-1.5 rounded-full border border-[#3b69b8]/60 bg-[#172e59] px-2.5 py-1 font-mono text-[11px] font-medium text-[#93c5fd]">
					<Building2 class="h-3 w-3" />
					Centralized · Federated Account
				</span>

				<div class="flex items-center gap-3">
					<button
						type="button"
						onclick={() => (showRelayConfig = !showRelayConfig)}
						aria-label="Configure Relay Endpoint"
						class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#2f5394] bg-[#0a152b] px-2.5 py-1 text-xs text-[#bfdbfe] transition hover:border-[#60a5fa]"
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
							class="cursor-pointer text-xs text-[#93c5fd] hover:underline"
						>
							← All options
						</button>
					{/if}
				</div>
			</div>
		{/if}

		{#if showRelayConfig}
			<RelayOverridePanel
				tone="federated"
				class="mb-4"
				onSaved={() => (showRelayConfig = false)}
				onReset={() => (showRelayConfig = false)}
			/>
		{/if}

		{#if !isAvailable && !pending}
			<div class="space-y-4 py-2">
				<div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#475569] bg-[#1e293b] text-[#94a3b8]">
					<Lock class="h-5 w-5" />
				</div>
				<div class="space-y-1.5">
					<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
						Federated Accounts Not Enabled
					</h2>
					<p class="text-sm leading-relaxed text-[#b8cceb]">
						{#if !relay?.connected}
							The relay is currently offline. Connect to an accounts-enabled relay or use Classic P2P instead.
						{:else if !relay.httpAvailable}
							This relay is connected without an HTTP accounts endpoint. Use Classic P2P instead.
						{:else}
							This relay does not advertise <span class="font-mono text-[#93c5fd]">--accounts</span> support. Use Classic P2P to generate your own keypair.
						{/if}
					</p>
				</div>

				{#if onSwitchToP2p}
					<button
						type="button"
						onclick={onSwitchToP2p}
						class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#10b981] px-4 py-3 text-sm font-semibold text-[#052e16] transition hover:bg-[#34d399]"
					>
						<Sprout class="h-4 w-4" />
						Use Classic P2P Instead →
					</button>
				{/if}
			</div>
		{:else}
			{#if showModeToggle}
				<div class="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-[#2b4d8c] bg-[#0a152b] p-1">
					<button
						type="button"
						onclick={() => switchMode('signup')}
						class={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
							mode === 'signup'
								? 'bg-[#1e3a6e] text-white shadow-sm'
								: 'text-[#93c5fd]/75 hover:text-[#e8f0ff]'
						}`}
					>
						Create Account
					</button>
					<button
						type="button"
						onclick={() => switchMode('login')}
						class={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition ${
							mode === 'login'
								? 'bg-[#1e3a6e] text-white shadow-sm'
								: 'text-[#93c5fd]/75 hover:text-[#e8f0ff]'
						}`}
					>
						Sign In
					</button>
				</div>
			{/if}

			{#if inlineError}
				<div class="mb-4 flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-950/50 p-3 text-xs text-red-200">
					<AlertTriangle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
					<span>{inlineError}</span>
				</div>
			{/if}

			{#if view === 'hub'}
				<MethodHubView
					{mode}
					{capabilities}
					onSelectView={switchView}
					onOAuthStart={handleOAuthStart}
					{onSwitchToP2p}
				/>
			{:else if view === 'password'}
				<PasswordAuthForm
					{mode}
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
					onBack={() => switchView('hub')}
				/>
			{:else if view === 'passkey'}
				<PasskeyAuthForm
					{mode}
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
					onPending={handlePending}
					onBack={() => switchView('hub')}
				/>
			{:else if view === 'magic-link' || view === 'magic-link-sent'}
				<MagicLinkForm
					{mode}
					sent={view === 'magic-link-sent'}
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
					onSentChange={(sent) => switchView(sent ? 'magic-link-sent' : 'magic-link')}
					onBack={() => switchView('hub')}
				/>
			{:else if view === 'vault-setup' && pending}
				<VaultSetupView
					{pending}
					hasPasskey={capabilities.hasPasskey}
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
				/>
			{:else if view === 'vault-pin-unlock'}
				<VaultUnlockView
					{pending}
					hasPasskey={capabilities.hasPasskey}
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
					onSwitchToPasswordLogin={() => {
						mode = 'login';
						switchView('password');
					}}
					onRecover={() => switchView('recover')}
				/>
			{:else if view === 'recover'}
				<AccountRecoverForm
					{isBusy}
					{requireRelayBaseUrl}
					onBusyChange={(busy) => (isBusy = busy)}
					onError={(msg) => (inlineError = msg)}
					onBack={() =>
						switchView(pending?.mode === 'unlock' ? 'vault-pin-unlock' : 'hub')}
				/>
			{/if}
		{/if}
	</div>
</div>
