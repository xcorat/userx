<script lang="ts">
	import { sessionStore } from '$lib/stores/session.svelte';

	interface Props {
		extractive?: boolean;
		unlockLabel?: string;
		onBrandClick: () => void;
		onUnlock: () => void;
		onFeed: () => void;
		onSkip?: () => void;
	}

	let {
		extractive = false,
		unlockLabel = 'Unlock',
		onBrandClick,
		onUnlock,
		onFeed,
		onSkip
	}: Props = $props();
</script>

<header class="pointer-events-none fixed top-0 right-0 left-0 z-30 flex items-center justify-between px-5 py-4 sm:px-8">
	<button
		type="button"
		onclick={onBrandClick}
		class="pointer-events-auto flex cursor-pointer items-center gap-2.5 text-left"
	>
		<svg class="h-7 w-7" viewBox="0 0 32 32" fill="none" aria-hidden="true">
			{#if extractive}
				<circle
					cx="16"
					cy="16"
					r="14"
					stroke="#2563eb"
					stroke-opacity="0.5"
					stroke-width="1.5"
				/>
				<path d="M16 7C18.5 10.5 18.5 14 16 16C13.5 14 13.5 10.5 16 7Z" fill="#dc2626" />
				<path d="M24.5 13C21.8 16.2 18.5 17 16 16C17.2 13.4 20.6 11.7 24.5 13Z" fill="#2563eb" />
				<path d="M21.2 23.2C17.5 21.8 15.8 18.8 16 16C18.8 16.4 21.2 19.2 21.2 23.2Z" fill="#1d4ed8" />
				<path d="M10.8 23.2C10.8 19.2 13.2 16.4 16 16C16.2 18.8 14.5 21.8 10.8 23.2Z" fill="#60a5fa" />
				<path d="M7.5 13C11.4 11.7 14.8 13.4 16 16C13.5 17 10.2 16.2 7.5 13Z" fill="#ef4444" fill-opacity="0.9" />
				<circle cx="16" cy="16" r="2.2" fill="#0f2347" />
			{:else}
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
			{/if}
		</svg>
		<span
			class={`font-serif-hero text-lg tracking-wide transition-colors duration-500 ${
				extractive ? 'text-[#0f2347]' : 'text-foreground'
			}`}
		>
			Araliya
		</span>
	</button>

	<div class="pointer-events-auto flex items-center gap-2 sm:gap-3">
		{#if !sessionStore.isLoggedIn}
			<button
				type="button"
				onclick={onUnlock}
				class={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
					extractive
						? 'border-[#2563eb]/35 bg-white/95 text-[#1d4ed8] hover:bg-[#eff6ff]'
						: 'border-primary/35 bg-card/90 text-foreground hover:bg-secondary'
				}`}
			>
				{unlockLabel}
			</button>
		{:else}
			<button
				type="button"
				onclick={onFeed}
				class={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
					extractive
						? 'border-[#2563eb]/35 bg-white/95 text-[#1d4ed8] hover:bg-[#eff6ff]'
						: 'border-primary/35 bg-card/90 text-foreground hover:bg-secondary'
				}`}
			>
				Feed →
			</button>
		{/if}

		{#if onSkip}
			<button
				type="button"
				onclick={onSkip}
				class={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
					extractive
						? 'bg-white/90 text-[#334e73] backdrop-blur-sm hover:bg-[#eff6ff] hover:text-[#0f2347]'
						: 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground'
				}`}
			>
				Skip intro →
			</button>
		{/if}
	</div>
</header>
