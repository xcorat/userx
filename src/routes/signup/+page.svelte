<script lang="ts">
	import { goto } from '$app/navigation';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';
	import KeypairCustodyScreen from '$lib/components/onboarding/KeypairCustodyScreen.svelte';
	import { RefreshCw } from 'lucide-svelte';

	let decoration = $derived(themeStore.currentTheme.decoration);
	let preferredCustodyMode = $derived<'browser-encrypted' | 'manual-no-store'>(
		sessionStore.custodyMode === 'manual-no-store' ? 'manual-no-store' : 'browser-encrypted'
	);
</script>

{#if !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else}
	<div class="relative h-dvh w-full overflow-hidden bg-background text-foreground">
		<!-- Ambient Background Layer -->
		<div class="pointer-events-none fixed inset-0 z-0">
			{#if decoration === 'grid'}
				<div class="theme-deco-grid absolute inset-0 opacity-35"></div>
			{:else if decoration === 'aura'}
				<div class="theme-deco-aura absolute inset-0"></div>
			{:else if decoration === 'editorial'}
				<div class="theme-deco-editorial absolute inset-0"></div>
			{:else if decoration === 'paper'}
				<div class="theme-deco-paper absolute inset-0"></div>
			{/if}
			<div
				class="absolute inset-0"
				style="background: radial-gradient(circle at 18% 18%, color-mix(in oklab, var(--illus-green) 20%, transparent), transparent 48%), radial-gradient(circle at 82% 24%, color-mix(in oklab, var(--illus-blue) 16%, transparent), transparent 46%), radial-gradient(circle at 72% 82%, color-mix(in oklab, var(--illus-earth) 14%, transparent), transparent 48%);"
			></div>
		</div>

		<!-- Top Minimal Navigation Bar -->
		<header class="pointer-events-none fixed top-0 right-0 left-0 z-30 flex items-center justify-between px-5 py-4 sm:px-8">
			<button
				type="button"
				onclick={() => goto('/intro/entry')}
				class="pointer-events-auto flex cursor-pointer items-center gap-2.5 text-left"
			>
				<svg class="h-7 w-7" viewBox="0 0 32 32" fill="none" aria-hidden="true">
					<circle
						cx="16"
						cy="16"
						r="14"
						stroke="var(--primary)"
						stroke-opacity="0.5"
						stroke-width="1.5"
					/>
					<path d="M16 7C18.5 10.5 18.5 14 16 16C13.5 14 13.5 10.5 16 7Z" fill="var(--illus-earth)" />
					<path d="M24.5 13C21.8 16.2 18.5 17 16 16C17.2 13.4 20.6 11.7 24.5 13Z" fill="var(--illus-green)" />
					<path d="M21.2 23.2C17.5 21.8 15.8 18.8 16 16C18.8 16.4 21.2 19.2 21.2 23.2Z" fill="var(--primary)" />
					<path d="M10.8 23.2C10.8 19.2 13.2 16.4 16 16C16.2 18.8 14.5 21.8 10.8 23.2Z" fill="var(--illus-blue)" />
					<path d="M7.5 13C11.4 11.7 14.8 13.4 16 16C13.5 17 10.2 16.2 7.5 13Z" fill="var(--accent)" fill-opacity="0.9" />
					<circle cx="16" cy="16" r="2.2" fill="var(--foreground)" />
				</svg>
				<span class="font-serif-hero text-lg tracking-wide text-foreground">Araliya</span>
			</button>

			<div class="pointer-events-auto flex items-center gap-2 sm:gap-3">
				{#if !sessionStore.isLoggedIn}
					<button
						type="button"
						onclick={() => sessionStore.openUnlockScreen()}
						class="cursor-pointer rounded-full border border-primary/35 bg-card/90 px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						Login
					</button>
				{:else}
					<button
						type="button"
						onclick={() => sessionStore.setOnboardingStep('feed')}
						class="cursor-pointer rounded-full border border-primary/35 bg-card/90 px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						Feed →
					</button>
				{/if}
			</div>
		</header>

		<div class="relative z-10 flex h-dvh w-full items-start justify-center overflow-y-auto px-4 pt-16 pb-8 sm:items-center">
			<KeypairCustodyScreen
				isActive={true}
				{preferredCustodyMode}
				custodyChosenInIntro={sessionStore.custodyChosenInIntro}
				onChangeCustodyMode={(mode) => sessionStore.setPreferredCustodyMode(mode, true)}
				onBackToTools={() => goto('/intro/tools')}
				onReplayIntro={() => goto('/intro/entry')}
			/>
		</div>
	</div>
{/if}
