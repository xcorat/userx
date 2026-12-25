<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getDefaultRouteForSession } from '$lib/config/routes';
	import { sessionStore } from '$lib/stores/session.svelte';
	import FeedChannelsTab from '$lib/components/channels/FeedChannelsTab.svelte';
	import QuestionFeed from '$lib/components/feed/QuestionFeed.svelte';
	import { Compass, Flame, RefreshCw } from 'lucide-svelte';

	type FeedTopTab = 'feed' | 'channels';

	let activeTopTab = $derived<FeedTopTab>(
		page.url.searchParams.get('tab') === 'channels' ? 'channels' : 'feed'
	);

	function switchTopTab(tab: FeedTopTab) {
		const target = tab === 'channels' ? '/?tab=channels' : '/';
		if (`${page.url.pathname}${page.url.search}` !== target) {
			goto(target, { replaceState: true, noScroll: true });
		}
	}

	$effect(() => {
		if (!sessionStore.isInitialized) return;
		const hash = window.location.hash;
		if (
			hash &&
			(hash.includes('magic_token=') ||
				hash.includes('oauth_provider=') ||
				hash.includes('oauth_error=') ||
				hash.includes('oauth_linked='))
		) {
			goto(`/auth/callback${hash}`, { replaceState: true });
			return;
		}
		const target = getDefaultRouteForSession(sessionStore);
		if (target !== '/') {
			goto(target, { replaceState: true });
			return;
		}
		sessionStore.setActiveTab('feed');
	});
</script>

{#if !sessionStore.isInitialized}
	<div class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
		<RefreshCw class="h-6 w-6 animate-spin text-primary" />
		<p class="font-mono text-xs text-muted-foreground">Restoring encrypted session…</p>
	</div>
{:else if sessionStore.isLoggedIn && !sessionStore.isVouchExpired && sessionStore.onboardingStep === 'feed'}
	<div class="flex h-full flex-col overflow-hidden">
		<div class="shrink-0 px-5 pt-3 pb-1 md:px-8">
			<div
				role="tablist"
				aria-label="Feed view"
				class="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/50 p-1"
			>
				<button
					type="button"
					role="tab"
					aria-selected={activeTopTab === 'feed'}
					onclick={() => switchTopTab('feed')}
					class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors ${
						activeTopTab === 'feed'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<Flame class="h-3.5 w-3.5" />
					Feed
				</button>
				<button
					type="button"
					role="tab"
					aria-selected={activeTopTab === 'channels'}
					onclick={() => switchTopTab('channels')}
					class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium transition-colors ${
						activeTopTab === 'channels'
							? 'bg-card text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					}`}
				>
					<Compass class="h-3.5 w-3.5" />
					Channels
				</button>
			</div>
		</div>

		<div class="min-h-0 flex-1 overflow-hidden">
			{#if activeTopTab === 'channels'}
				<FeedChannelsTab onOpenGeneralFeed={() => switchTopTab('feed')} />
			{:else}
				<QuestionFeed />
			{/if}
		</div>
	</div>
{/if}
