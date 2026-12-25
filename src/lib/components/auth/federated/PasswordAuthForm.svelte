<script lang="ts">
	import {
		loginWithOpaquePassword,
		registerWithOpaquePassword
	} from '$lib/services/accounts.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { FedMode } from './types';
	import { toast } from 'svelte-sonner';
	import { ArrowLeft, Eye, EyeOff, RefreshCw } from 'lucide-svelte';

	interface Props {
		mode: FedMode;
		isBusy: boolean;
		requireRelayBaseUrl: () => string;
		onBusyChange: (busy: boolean) => void;
		onError: (msg: string | null) => void;
		onBack: () => void;
	}

	let { mode, isBusy, requireRelayBaseUrl, onBusyChange, onError, onBack }: Props = $props();

	let username = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let showPassword = $state(false);

	$effect(() => {
		void mode;
		password = '';
		confirmPassword = '';
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onError(null);
		const cleanedUsername = username.trim().replace(/^@+/, '');
		if (cleanedUsername.length < 2) {
			onError('Enter a username with at least 2 characters.');
			return;
		}
		if (password.length < 8) {
			onError('Password must be at least 8 characters.');
			return;
		}
		if (mode === 'signup' && password !== confirmPassword) {
			onError('Passwords do not match.');
			return;
		}

		onBusyChange(true);
		try {
			const baseUrl = requireRelayBaseUrl();
			const res =
				mode === 'signup'
					? await registerWithOpaquePassword(baseUrl, cleanedUsername, password)
					: await loginWithOpaquePassword(baseUrl, cleanedUsername, password);
			password = '';
			confirmPassword = '';
			await sessionStore.completeFederatedAuth(res, {
				username: mode === 'signup' ? cleanedUsername : undefined,
				authMethod: 'opaque_password'
			});
			toast.success(
				mode === 'signup'
					? 'Account created! Complete human vouching next.'
					: 'Signed in with OPAQUE password'
			);
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Authentication failed';
			onError(msg);
			toast.error(msg);
		} finally {
			onBusyChange(false);
		}
	}
</script>

<form onsubmit={handleSubmit} class="space-y-4">
	<button
		type="button"
		onclick={onBack}
		class="inline-flex cursor-pointer items-center gap-1 text-xs text-[#93c5fd] hover:underline"
	>
		<ArrowLeft class="h-3.5 w-3.5" />
		All federated methods
	</button>

	<div>
		<h2 class="font-serif-hero text-2xl font-semibold text-[#f1f6ff]">
			{mode === 'signup' ? 'OPAQUE Sign Up' : 'OPAQUE Sign In'}
		</h2>
		<p class="mt-1 text-xs text-[#b8cceb]">
			Your password is verified via RFC 9807 OPAQUE and unlocks your vault client-side. It never leaves your browser in plaintext.
		</p>
	</div>

	<div class="space-y-3">
		<div class="space-y-1">
			<label for="fed-username" class="block text-xs font-medium text-[#dbeafe]">
				Username
			</label>
			<input
				id="fed-username"
				type="text"
				bind:value={username}
				placeholder="alice"
				required
				minlength={2}
				autocapitalize="none"
				autocomplete="username"
				class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
			/>
		</div>

		<div class="space-y-1">
			<label for="fed-password" class="block text-xs font-medium text-[#dbeafe]">
				Password {mode === 'signup' ? '(min 8 characters)' : ''}
			</label>
			<div class="relative">
				<input
					id="fed-password"
					type={showPassword ? 'text' : 'password'}
					bind:value={password}
					placeholder="Enter password"
					required
					minlength={8}
					autocomplete={mode === 'signup' ? 'new-password' : 'current-password'}
					class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] py-3 pr-10 pl-4 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
				/>
				<button
					type="button"
					onclick={() => (showPassword = !showPassword)}
					aria-label={showPassword ? 'Hide password' : 'Show password'}
					class="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#93c5fd]/70 hover:text-white"
				>
					{#if showPassword}
						<EyeOff class="h-4 w-4" />
					{:else}
						<Eye class="h-4 w-4" />
					{/if}
				</button>
			</div>
		</div>

		{#if mode === 'signup'}
			<div class="space-y-1">
				<label for="fed-password-confirm" class="block text-xs font-medium text-[#dbeafe]">
					Confirm Password
				</label>
				<input
					id="fed-password-confirm"
					type={showPassword ? 'text' : 'password'}
					bind:value={confirmPassword}
					placeholder="Repeat password"
					required
					minlength={8}
					autocomplete="new-password"
					class="w-full rounded-xl border border-[#2f5394] bg-[#0a152b] px-4 py-3 text-sm text-[#e8f0ff] placeholder:text-[#93c5fd]/40 focus:border-[#60a5fa] focus:outline-none"
				/>
			</div>
		{/if}
	</div>

	<button
		type="submit"
		disabled={isBusy}
		class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-semibold text-white transition hover:bg-[#3b82f6] disabled:opacity-50"
	>
		{#if isBusy}
			<RefreshCw class="h-4 w-4 animate-spin" />
			<span>{mode === 'signup' ? 'Creating account…' : 'Signing in…'}</span>
		{:else}
			<span>{mode === 'signup' ? 'Create Account & Continue →' : 'Sign In →'}</span>
		{/if}
	</button>
</form>
