<script lang="ts">
	import type { OAuthProvider } from '$lib/services/accounts.service';
	import type { FedMode, FedView, FederatedCapabilities } from './types';
	import { Fingerprint, KeyRound, Mail, RotateCcw } from 'lucide-svelte';

	interface Props {
		mode: FedMode;
		capabilities: FederatedCapabilities;
		onSelectView: (view: FedView) => void;
		onOAuthStart: (provider: OAuthProvider) => void;
		onSwitchToP2p?: () => void;
	}

	let { mode, capabilities, onSelectView, onOAuthStart, onSwitchToP2p }: Props = $props();

	let socialProviders = $derived<Array<{ id: OAuthProvider; label: string; enabled: boolean }>>([
		{ id: 'google', label: 'Google', enabled: capabilities.hasGoogle },
		{ id: 'facebook', label: 'Facebook', enabled: capabilities.hasFacebook },
		{ id: 'x', label: 'X', enabled: capabilities.hasX }
	]);
</script>

{#snippet orDivider()}
	<div class="flex items-center gap-3 py-0.5" aria-hidden="true">
		<div class="h-px flex-1 bg-[#244278]"></div>
		<span class="font-mono text-[10px] font-semibold tracking-widest text-[#93c5fd]/75 uppercase">
			OR
		</span>
		<div class="h-px flex-1 bg-[#244278]"></div>
	</div>
{/snippet}

<div class="space-y-4">
	<div>
		<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
			{mode === 'signup' ? 'Choose How to Create Your Account' : 'Choose How to Sign In'}
		</h2>
		<p class="mt-1 text-xs leading-relaxed text-[#b8cceb]">
			Pick one enabled option below. Your identity key stays encrypted client-side before touching the relay.
		</p>
	</div>

	<!-- Primary Methods -->
	<div class="space-y-2">
		<p class="font-mono text-[11px] tracking-wider text-[#93c5fd]/70 uppercase">
			Choose one method
		</p>
		<button
			type="button"
			disabled={!capabilities.hasPasskey}
			onclick={() => onSelectView('passkey')}
			class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
				capabilities.hasPasskey
					? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
					: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
			}`}
		>
			<div class="flex items-center gap-3">
				<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
					<Fingerprint class="h-4 w-4" />
				</div>
				<div>
					<p class="text-sm font-semibold text-[#f1f6ff]">Passkey</p>
					<p class="text-xs text-[#93c5fd]/80">
						Touch ID, Face ID, or security key (WebAuthn PRF)
					</p>
				</div>
			</div>
			<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
				{capabilities.hasPasskey ? '→' : 'Not enabled'}
			</span>
		</button>

		{@render orDivider()}

		<button
			type="button"
			disabled={!capabilities.hasOpaquePassword}
			onclick={() => onSelectView('password')}
			class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
				capabilities.hasOpaquePassword
					? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
					: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
			}`}
		>
			<div class="flex items-center gap-3">
				<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
					<KeyRound class="h-4 w-4" />
				</div>
				<div>
					<p class="text-sm font-semibold text-[#f1f6ff]">Username &amp; Password</p>
					<p class="text-xs text-[#93c5fd]/80">
						OPAQUE password protocol — password never sent
					</p>
				</div>
			</div>
			<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
				{capabilities.hasOpaquePassword ? '→' : 'Not enabled'}
			</span>
		</button>

		{@render orDivider()}

		<button
			type="button"
			disabled={!capabilities.hasMagicLink}
			onclick={() => onSelectView('magic-link')}
			class={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
				capabilities.hasMagicLink
					? 'cursor-pointer border-[#3b69b8] bg-[#13264a] hover:border-[#60a5fa] hover:bg-[#193261]'
					: 'cursor-not-allowed border-[#334155] bg-[#111c30] opacity-45 grayscale'
			}`}
		>
			<div class="flex items-center gap-3">
				<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d3f7a] text-[#93c5fd]">
					<Mail class="h-4 w-4" />
				</div>
				<div>
					<p class="text-sm font-semibold text-[#f1f6ff]">Email Magic Link</p>
					<p class="text-xs text-[#93c5fd]/80">
						One-time sign-in link (paired with PIN or Passkey)
					</p>
				</div>
			</div>
			<span class="shrink-0 font-mono text-[11px] text-[#93c5fd]">
				{capabilities.hasMagicLink ? '→' : 'Not enabled'}
			</span>
		</button>
	</div>

	{@render orDivider()}

	<!-- Social OAuth Providers -->
	<div class="space-y-2">
		<p class="font-mono text-[11px] tracking-wider text-[#93c5fd]/70 uppercase">
			Social Providers
		</p>
		<div class="grid grid-cols-3 gap-2">
			{#each socialProviders as provider (provider.id)}
				<button
					type="button"
					disabled={!provider.enabled}
					onclick={() => onOAuthStart(provider.id)}
					class={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold transition ${
						provider.enabled
							? 'cursor-pointer border-[#3b69b8] bg-[#13264a] text-[#f1f6ff] hover:border-[#60a5fa] hover:bg-[#193261]'
							: 'cursor-not-allowed border-[#334155] bg-[#111c30] text-[#94a3b8] opacity-45 grayscale'
					}`}
				>
					<span>{provider.label}</span>
					{#if !provider.enabled}
						<span class="font-mono text-[9px] font-normal">Not enabled</span>
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#244278] pt-3 text-xs">
		<button
			type="button"
			onclick={() => onSelectView('recover')}
			class="inline-flex cursor-pointer items-center gap-1 text-[#93c5fd] hover:underline"
		>
			<RotateCcw class="h-3 w-3" />
			Lost password or PIN? Recover with key
		</button>

		{#if onSwitchToP2p}
			<button
				type="button"
				onclick={onSwitchToP2p}
				class="cursor-pointer text-[#6ee7b7] hover:underline"
			>
				Classic P2P →
			</button>
		{/if}
	</div>
</div>
