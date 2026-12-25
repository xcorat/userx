<script lang="ts">
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';
	import { araliyaService, pubkeyToHex } from '$lib/services/araliya.service';
	import { isPseudonymousHandle, ledgerStore } from '$lib/stores/ledger.svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type {
		DirectoryUser,
		IssuedVouchCard,
		PublicProfileField,
		QuestionItem
	} from '$lib/types';
	import { buildInviteLink, formatTimeRemaining } from '$lib/utils';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Separator } from '$lib/components/ui/separator';
	import { toast } from 'svelte-sonner';
	import {
		ArrowLeft,
		ChevronRight,
		Clock,
		Copy,
		Globe,
		HelpCircle,
		KeyRound,
		Link2,
		RefreshCw,
		Search,
		ShieldCheck,
		User,
		UserCheck,
		UserPlus,
		Users,
		X
	} from 'lucide-svelte';

	type UsersTab = 'directory' | 'yours' | 'open';

	interface ResolvedVoucherInfo {
		pubkeyHex: string;
		handle: string | null;
		isGenesis: boolean;
		directoryUser: DirectoryUser | null;
	}

	const PAGE_LIMIT = 50;
	const MIN_PUBLIC_USERS_PER_BATCH = 20;
	const MAX_SCAN_PAGES = 5;

	const FIELD_LABELS: Record<string, string> = {
		realName: 'Name',
		dateOfBirth: 'Date of Birth',
		pronouns: 'Pronouns',
		username: 'Username'
	};

	let activeTab = $state<UsersTab>('directory');
	let nowMs = $state(Date.now());

	let users = $state<DirectoryUser[]>([]);
	let nextCursor = $state<string | null>(null);
	let isLoading = $state(false);
	let isLoadingMore = $state(false);
	let loadError = $state<string | null>(null);

	let searchQuery = $state('');
	let exactMatchUser = $state<DirectoryUser | null>(null);
	let isSearchingExact = $state(false);

	let selectedUser = $state<DirectoryUser | null>(null);
	let publicFields = $state<PublicProfileField[]>([]);
	let isLoadingProfile = $state(false);
	let profileError = $state<string | null>(null);
	let vouchedBy = $state<ResolvedVoucherInfo | null>(null);
	let isLoadingVouchInfo = $state(false);

	let vouchTtlHours = $state<number | null>(72);
	let isVouchingSubject = $state<string | null>(null);
	let isWithdrawingOpen = $state(false);
	let lastIssuedCard = $state<IssuedVouchCard | null>(null);

	let profileRequestSeq = 0;

	let myPubkeyHex = $derived(pubkeyToHex(sessionStore.identity?.userPubkey ?? ''));
	let rootPubkeyHex = $derived(pubkeyToHex(sessionStore.relayStatus?.rootPubkey ?? ''));
	let cleanedQuery = $derived(searchQuery.trim().replace(/^@+/, '').toLowerCase());

	let myInviteLink = $derived.by(() => {
		const pk = sessionStore.identity?.userPubkey;
		if (!browser || !pk) return '';
		const publicHandle =
			ledgerStore.profile.username.visibility === 'public'
				? ledgerStore.profile.username.value
				: null;
		return buildInviteLink(window.location.origin, pk, publicHandle);
	});

	let lastIssuedInviteLink = $derived.by(() => {
		if (!browser || !lastIssuedCard) return '';
		const by =
			ledgerStore.profile.username.visibility === 'public'
				? ledgerStore.profile.username.value.trim()
				: '';
		const byParam = by ? `&by=${encodeURIComponent(by)}` : '';
		return `${window.location.origin}/?vouch=${encodeURIComponent(lastIssuedCard.vouchCardToken)}${byParam}`;
	});

	let isRefreshingActiveTab = $derived(
		activeTab === 'directory'
			? isLoading
			: activeTab === 'yours'
				? sessionStore.isLoadingIncomingVouches || sessionStore.isCheckingVouch
				: sessionStore.isLoadingOpenVouches
	);

	function displayUsername(user: DirectoryUser): string {
		return rootPubkeyHex && user.userPubkeyHex.toLowerCase() === rootPubkeyHex.toLowerCase()
			? 'araliya'
			: user.username;
	}

	function matchesDirectoryQuery(user: DirectoryUser, query: string): boolean {
		if (!query) return true;
		return (
			displayUsername(user).toLowerCase().includes(query) ||
			user.username.toLowerCase().includes(query) ||
			user.displayName.toLowerCase().includes(query) ||
			user.userPubkeyHex.toLowerCase().startsWith(query)
		);
	}

	let filteredUsers = $derived.by(() => {
		const list = users.filter((u) => matchesDirectoryQuery(u, cleanedQuery));
		if (
			exactMatchUser &&
			!isPseudonymousHandle(exactMatchUser.username, exactMatchUser.userPubkeyHex) &&
			matchesDirectoryQuery(exactMatchUser, cleanedQuery) &&
			!list.some((u) => u.userPubkeyHex === exactMatchUser?.userPubkeyHex)
		) {
			list.push(exactMatchUser);
		}
		return list.sort((a, b) =>
			displayUsername(a).toLowerCase().localeCompare(displayUsername(b).toLowerCase())
		);
	});

	let selectedUserQuestions = $derived.by(() => {
		if (!selectedUser) return [];
		const targetPk = selectedUser.userPubkeyHex.toLowerCase();
		return ledgerStore.questions.filter(
			(q) => q.authorPubkeyHex.toLowerCase() === targetPk
		);
	});

	let visiblePublicFields = $derived.by(() => {
		if (!selectedUser) return [];
		const targetUsername = displayUsername(selectedUser);
		const handleLower = targetUsername.toLowerCase();
		return publicFields
			.map((field) => ({
				key: field.key,
				label: FIELD_LABELS[field.key] ?? field.key,
				value: field.key === 'username' ? targetUsername : field.value.trim(),
				updatedAt: field.updatedAt
			}))
			.filter((field) => {
				if (!field.value) return false;
				if (field.key === 'username' && field.value.toLowerCase() === handleLower) {
					return false;
				}
				return true;
			});
	});

	function truncatePk(pk: string): string {
		if (!pk || pk.length <= 18) return pk;
		return `${pk.slice(0, 8)}…${pk.slice(-6)}`;
	}

	function formatJoinedDate(ms: number): string | null {
		if (!ms || ms <= 0) return null;
		try {
			return new Date(ms).toLocaleDateString(undefined, {
				year: 'numeric',
				month: 'short',
				day: 'numeric'
			});
		} catch {
			return null;
		}
	}

	function totalQuestionResponses(question: QuestionItem): number {
		return Object.values(question.communityCounts).reduce((sum, count) => sum + count, 0);
	}

	async function copyText(label: string, value: string) {
		if (!value) return;
		try {
			await navigator.clipboard.writeText(value);
			toast.success(`Copied ${label}`);
		} catch {
			toast.error(`Could not copy ${label}`);
		}
	}

	function switchTab(tab: UsersTab) {
		activeTab = tab;
		if (tab === 'directory' && users.length === 0 && !isLoading) {
			void loadPublicUsers(true);
		} else if (tab === 'yours' && sessionStore.isAdmitted) {
			void sessionStore.refreshIncomingVouchRequests();
		} else if (tab === 'open') {
			void sessionStore.refreshOpenVouchRequests();
		}
	}

	function refreshActiveTab() {
		if (activeTab === 'directory') {
			void loadPublicUsers(true);
		} else if (activeTab === 'yours') {
			if (sessionStore.isAdmitted) {
				void sessionStore.refreshIncomingVouchRequests();
			} else {
				void sessionStore.checkAndAutoCompleteVouch();
			}
		} else {
			void sessionStore.refreshOpenVouchRequests();
		}
	}

	async function loadPublicUsers(reset: boolean): Promise<void> {
		if (reset && isLoading) return;
		if (!reset && (isLoadingMore || isLoading || nextCursor === null)) return;

		if (reset) {
			isLoading = true;
			loadError = null;
		} else {
			isLoadingMore = true;
			loadError = null;
		}

		try {
			let cursor = reset ? null : nextCursor;
			const baseList = reset ? [] : [...users];
			const seen = new Set(baseList.map((u) => u.userPubkeyHex));
			let newlyAdded = 0;
			let pagesFetched = 0;

			while (pagesFetched < MAX_SCAN_PAGES) {
				const page = await araliyaService.listUsers(PAGE_LIMIT, cursor);
				pagesFetched += 1;
				cursor = page.nextCursor;

				for (const candidate of page.items) {
					if (!candidate.userPubkeyHex || !candidate.username) continue;
					if (isPseudonymousHandle(candidate.username, candidate.userPubkeyHex)) continue;
					if (seen.has(candidate.userPubkeyHex)) continue;
					seen.add(candidate.userPubkeyHex);
					baseList.push(candidate);
					newlyAdded += 1;
				}

				if (cursor === null || newlyAdded >= MIN_PUBLIC_USERS_PER_BATCH) {
					break;
				}
			}

			users = baseList;
			nextCursor = cursor;
		} catch (err) {
			loadError = err instanceof Error ? err.message : 'Failed to load public users from relay';
		} finally {
			isLoading = false;
			isLoadingMore = false;
		}
	}

	async function searchRelayByHandle(event?: SubmitEvent): Promise<void> {
		event?.preventDefault();
		if (!cleanedQuery || isSearchingExact) return;

		isSearchingExact = true;
		try {
			const found = await araliyaService.lookupDirectoryUserByUsername(cleanedQuery);
			if (!found || isPseudonymousHandle(found.username, found.userPubkeyHex)) {
				exactMatchUser = null;
				toast.info(`No public user @${cleanedQuery} found on relay`);
				return;
			}
			exactMatchUser = found;
			if (!users.some((u) => u.userPubkeyHex === found.userPubkeyHex)) {
				users = [...users, found];
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to search relay directory');
		} finally {
			isSearchingExact = false;
		}
	}

	function clearSearch() {
		searchQuery = '';
		exactMatchUser = null;
	}

	async function resolveVoucherInfo(voucherPubkey: string): Promise<ResolvedVoucherInfo> {
		const voucherHex = pubkeyToHex(voucherPubkey).toLowerCase();
		const isGenesis = rootPubkeyHex.length > 0 && voucherHex === rootPubkeyHex.toLowerCase();
		if (isGenesis) {
			return {
				pubkeyHex: voucherHex,
				handle: 'araliya',
				isGenesis: true,
				directoryUser:
					users.find((u) => u.userPubkeyHex.toLowerCase() === voucherHex) ?? null
			};
		}

		const localMatch = users.find((u) => u.userPubkeyHex.toLowerCase() === voucherHex) ?? null;
		if (localMatch) {
			return {
				pubkeyHex: voucherHex,
				handle: displayUsername(localMatch),
				isGenesis: false,
				directoryUser: localMatch
			};
		}

		try {
			const fetched = await araliyaService.getUserByPubkey(voucherPubkey);
			if (fetched?.username && !isPseudonymousHandle(fetched.username, voucherHex)) {
				return {
					pubkeyHex: voucherHex,
					handle: fetched.username,
					isGenesis: false,
					directoryUser: {
						userPubkeyHex: voucherHex,
						username: fetched.username,
						displayName: fetched.display_name || fetched.username,
						createdAtMs: fetched.created_at_ms,
						updatedAtMs: fetched.updated_at_ms
					}
				};
			}
		} catch {
			// Fall back to truncated pubkey
		}

		return {
			pubkeyHex: voucherHex,
			handle: null,
			isGenesis: false,
			directoryUser: null
		};
	}

	async function openUserProfile(user: DirectoryUser): Promise<void> {
		selectedUser = user;
		publicFields = [];
		profileError = null;
		vouchedBy = null;
		isLoadingProfile = true;
		const isGenesisUser =
			rootPubkeyHex.length > 0 && user.userPubkeyHex.toLowerCase() === rootPubkeyHex.toLowerCase();
		isLoadingVouchInfo = !isGenesisUser;

		const seq = ++profileRequestSeq;
		if (ledgerStore.questions.length === 0 && rootPubkeyHex) {
			void ledgerStore.loadQuestionsFromRelay(rootPubkeyHex);
		}

		const fieldsPromise = araliyaService
			.getPublicProfileFields(user.userPubkeyHex)
			.then((fields) => {
				if (seq !== profileRequestSeq) return;
				publicFields = fields;
			})
			.catch((err) => {
				if (seq !== profileRequestSeq) return;
				profileError =
					err instanceof Error ? err.message : 'Failed to load public profile fields';
			})
			.finally(() => {
				if (seq === profileRequestSeq) {
					isLoadingProfile = false;
				}
			});

		const vouchPromise = isGenesisUser
			? Promise.resolve()
			: araliyaService
					.listVouches(user.userPubkeyHex)
					.then(async (certs) => {
						if (seq !== profileRequestSeq) return;
						const initial =
							certs.find((c) => c.role === 'initial_approval') ?? certs[0] ?? null;
						if (!initial?.voucherPubkey) return;
						const resolved = await resolveVoucherInfo(initial.voucherPubkey);
						if (seq !== profileRequestSeq) return;
						vouchedBy = resolved;
					})
					.catch(() => {
						// Optional metadata; hide silently on error
					})
					.finally(() => {
						if (seq === profileRequestSeq) {
							isLoadingVouchInfo = false;
						}
					});

		await Promise.allSettled([fieldsPromise, vouchPromise]);
	}

	function closeUserProfile() {
		profileRequestSeq += 1;
		selectedUser = null;
		publicFields = [];
		profileError = null;
		vouchedBy = null;
		isLoadingProfile = false;
		isLoadingVouchInfo = false;
	}

	async function handleApproveIncoming(subjectPubkey: string) {
		isVouchingSubject = subjectPubkey;
		try {
			const card = await sessionStore.approveIncomingVouch(subjectPubkey, vouchTtlHours);
			lastIssuedCard = card;
			toast.success('Vouch submitted to relay — their app can now auto-complete!');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to submit vouch');
		} finally {
			isVouchingSubject = null;
		}
	}

	async function handleDeclineIncoming(subjectPubkey: string) {
		isVouchingSubject = subjectPubkey;
		try {
			await sessionStore.declineIncomingVouch(subjectPubkey);
			toast.info('Vouch request declined');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to decline request');
		} finally {
			isVouchingSubject = null;
		}
	}

	async function handleApproveOpen(subjectPubkey: string) {
		isVouchingSubject = subjectPubkey;
		try {
			const card = await sessionStore.approveOpenVouch(subjectPubkey, vouchTtlHours);
			lastIssuedCard = card;
			toast.success('Open request vouched — their app can now auto-complete!');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to vouch for open request');
		} finally {
			isVouchingSubject = null;
		}
	}

	async function handleWithdrawOpen() {
		isWithdrawingOpen = true;
		try {
			await sessionStore.withdrawMyOpenVouchRequest();
			toast.info('Withdrew your open vouch request');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to withdraw open request');
		} finally {
			isWithdrawingOpen = false;
		}
	}

	onMount(() => {
		const timer = setInterval(() => {
			nowMs = Date.now();
		}, 15_000);

		void (async () => {
			if (!sessionStore.relayStatus) {
				await sessionStore.refreshRelayStatus().catch(() => null);
			}
			await loadPublicUsers(true);
			if (sessionStore.isAdmitted) {
				void sessionStore.refreshIncomingVouchRequests();
			}
			void sessionStore.refreshOpenVouchRequests();
		})();

		return () => clearInterval(timer);
	});
</script>

<div class="flex h-full flex-col overflow-hidden px-5 pt-4 pb-3 md:px-8">
	{#if selectedUser === null}
		<!-- Header -->
		<header class="flex items-center justify-between gap-2 pb-3">
			<div class="min-w-0">
				<div class="flex items-center gap-2">
					<h1 class="font-heading text-xl font-bold tracking-tight">Users</h1>
					{#if activeTab === 'directory'}
						<Badge variant="outline" class="font-mono text-xs">
							{users.length} public
						</Badge>
					{:else if activeTab === 'yours'}
						<Badge variant="outline" class="font-mono text-xs">
							{sessionStore.isAdmitted
								? `${sessionStore.incomingVouchRequests.length} incoming`
								: sessionStore.pendingVouchRequest
									? '1 pending'
									: '0 pending'}
						</Badge>
					{:else}
						<Badge variant="outline" class="font-mono text-xs">
							{sessionStore.openVouchRequests.length} open
						</Badge>
					{/if}
				</div>
				<p class="text-xs text-muted-foreground">
					{#if activeTab === 'directory'}
						Public handles on this relay
					{:else if activeTab === 'yours'}
						Your invite link &amp; direct vouch requests
					{:else}
						Unaddressed requests open to any admitted member
					{/if}
				</p>
			</div>

			<Button
				type="button"
				size="icon-sm"
				variant="outline"
				disabled={isRefreshingActiveTab}
				onclick={refreshActiveTab}
				aria-label="Refresh users view"
				class="cursor-pointer"
			>
				<RefreshCw class={`h-3.5 w-3.5 ${isRefreshingActiveTab ? 'animate-spin' : ''}`} />
			</Button>
		</header>

		<!-- Segmented Tab Switcher -->
		<div class="mb-3 grid shrink-0 grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/50 p-1">
			<button
				type="button"
				onclick={() => switchTab('directory')}
				class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors sm:text-sm ${
					activeTab === 'directory'
						? 'bg-card text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'
				}`}
			>
				<Users class="h-3.5 w-3.5" />
				Directory
			</button>
			<button
				type="button"
				onclick={() => switchTab('yours')}
				class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors sm:text-sm ${
					activeTab === 'yours'
						? 'bg-card text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'
				}`}
			>
				<UserCheck class="h-3.5 w-3.5" />
				<span class="truncate">Your Vouches</span>
				{#if sessionStore.incomingVouchRequests.length > 0}
					<span class="rounded-full bg-primary px-1.5 py-0.2 font-mono text-[11px] font-bold text-primary-foreground">
						{sessionStore.incomingVouchRequests.length}
					</span>
				{/if}
			</button>
			<button
				type="button"
				onclick={() => switchTab('open')}
				class={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors sm:text-sm ${
					activeTab === 'open'
						? 'bg-card text-foreground shadow-sm'
						: 'text-muted-foreground hover:text-foreground'
				}`}
			>
				<UserPlus class="h-3.5 w-3.5" />
				<span class="truncate">Open Requests</span>
				{#if sessionStore.openVouchRequests.length > 0}
					<span class="rounded-full bg-secondary px-1.5 py-0.2 font-mono text-[11px] font-bold text-foreground">
						{sessionStore.openVouchRequests.length}
					</span>
				{/if}
			</button>
		</div>

		{#if activeTab === 'directory'}
			<!-- Search Bar -->
			<form onsubmit={searchRelayByHandle} class="relative pb-3">
				<Search class="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
				<Input
					bind:value={searchQuery}
					oninput={() => {
						if (exactMatchUser && !matchesDirectoryQuery(exactMatchUser, cleanedQuery)) {
							exactMatchUser = null;
						}
					}}
					placeholder="Search public @handles…"
					autocapitalize="none"
					autocomplete="off"
					class="h-11 bg-card/80 pr-9 pl-9 text-sm"
				/>
				{#if searchQuery}
					<button
						type="button"
						onclick={clearSearch}
						aria-label="Clear search"
						class="absolute top-2 right-2.5 cursor-pointer rounded p-0.5 text-muted-foreground hover:text-foreground"
					>
						<X class="h-4 w-4" />
					</button>
				{/if}
			</form>

			<!-- Scrollable Public Users List -->
			<div class="min-h-0 flex-1 space-y-2 overflow-y-auto pb-4">
				{#if isLoading && users.length === 0}
					<div class="flex flex-col items-center justify-center gap-2.5 py-16 text-center">
						<RefreshCw class="h-5 w-5 animate-spin text-primary" />
						<p class="font-mono text-xs text-muted-foreground">Loading public handles…</p>
					</div>
				{:else if loadError && users.length === 0}
					<div class="space-y-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-center text-xs">
						<p class="text-destructive">{loadError}</p>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onclick={() => loadPublicUsers(true)}
							class="cursor-pointer text-xs"
						>
							Retry
						</Button>
					</div>
				{:else if filteredUsers.length === 0}
					<div class="space-y-3 rounded-2xl border border-dashed border-border p-6 text-center">
						<Users class="mx-auto h-6 w-6 text-muted-foreground" />
						<div class="space-y-1">
							<p class="text-xs font-semibold text-foreground">
								{cleanedQuery ? `No loaded handles match "${cleanedQuery}"` : 'No public handles found'}
							</p>
							<p class="text-xs leading-relaxed text-muted-foreground">
								Accounts with private handles stay hidden from the directory.
							</p>
						</div>
						{#if cleanedQuery}
							<Button
								type="button"
								size="sm"
								variant="outline"
								disabled={isSearchingExact}
								onclick={() => searchRelayByHandle()}
								class="cursor-pointer text-xs"
							>
								<Search class="mr-1.5 h-3.5 w-3.5" />
								{isSearchingExact ? 'Searching relay…' : `Search relay for @${cleanedQuery}`}
							</Button>
						{/if}
					</div>
				{:else}
					{#each filteredUsers as user (user.userPubkeyHex)}
						{@const isMe = myPubkeyHex.length > 0 && user.userPubkeyHex === myPubkeyHex}
						{@const isGenesis = rootPubkeyHex.length > 0 && user.userPubkeyHex === rootPubkeyHex}
						{@const username = displayUsername(user)}
						{@const showDisplayName =
							user.displayName.length > 0 &&
							user.displayName.toLowerCase() !== username.toLowerCase()}
						<button
							type="button"
							onclick={() => openUserProfile(user)}
							class="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-border/75 bg-card/85 p-4 text-left transition-colors hover:border-primary/45 hover:bg-card"
						>
							<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 font-heading text-sm font-bold text-primary">
								{username.slice(0, 1).toUpperCase()}
							</div>

							<div class="min-w-0 flex-1 space-y-0.5">
								<div class="flex flex-wrap items-center gap-1.5">
									<span class="truncate text-base font-semibold text-foreground">
										@{username}
									</span>
									{#if isMe}
										<Badge variant="secondary" class="px-1.5 py-0 text-xs">
											You
										</Badge>
									{/if}
									{#if isGenesis}
										<Badge variant="outline" class="border-primary/40 px-1.5 py-0 text-xs text-primary">
											<ShieldCheck class="mr-0.5 h-2.5 w-2.5" />
											Genesis
										</Badge>
									{/if}
								</div>

								<p class="truncate text-xs text-muted-foreground">
									{#if showDisplayName}
										<span>{user.displayName}</span>
										<span class="mx-1">·</span>
									{/if}
									<span class="font-mono">{truncatePk(user.userPubkeyHex)}</span>
								</p>
							</div>

							<ChevronRight class="h-4 w-4 shrink-0 text-muted-foreground" />
						</button>
					{/each}

					{#if cleanedQuery && !filteredUsers.some((u) => u.username.toLowerCase() === cleanedQuery)}
						<div class="pt-1">
							<Button
								type="button"
								size="sm"
								variant="ghost"
								disabled={isSearchingExact}
								onclick={() => searchRelayByHandle()}
								class="h-8 w-full cursor-pointer text-xs text-muted-foreground hover:text-foreground"
							>
								<Search class="mr-1.5 h-3 w-3" />
								{isSearchingExact ? 'Searching relay…' : `Search relay for exact @${cleanedQuery}`}
							</Button>
						</div>
					{/if}

					{#if nextCursor !== null}
						<div class="pt-2">
							<Button
								type="button"
								size="sm"
								variant="outline"
								disabled={isLoadingMore}
								onclick={() => loadPublicUsers(false)}
								class="h-9 w-full cursor-pointer text-xs"
							>
								{isLoadingMore ? 'Loading more…' : 'Load More'}
							</Button>
						</div>
					{/if}
				{/if}
			</div>
		{:else if activeTab === 'yours'}
			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto pb-4">
				{#if sessionStore.isAdmitted}
					<!-- Quick Invite Link Bar -->
					{#if myInviteLink}
						<div class="space-y-2 rounded-2xl border border-primary/30 bg-card/90 p-3.5">
							<div class="flex items-center justify-between gap-2">
								<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
									<Link2 class="h-3.5 w-3.5 text-primary" />
									Your Invite Link
								</span>
								<Button
									type="button"
									size="sm"
									variant="outline"
									onclick={() => copyText('invite link', myInviteLink)}
									class="h-7 cursor-pointer px-2.5 text-xs font-semibold"
								>
									<Copy class="mr-1 h-3 w-3" />
									Copy Invite Link
								</Button>
							</div>
							<p class="truncate rounded-lg border border-border/60 bg-background/70 px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
								{myInviteLink}
							</p>
						</div>
					{/if}

					<!-- TTL Selector -->
					<div class="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/75 px-3.5 py-2.5 text-xs">
						<span class="text-muted-foreground">Vouch validity:</span>
						<div class="flex items-center gap-1">
							{#each [
								{ label: '24h', hours: 24 },
								{ label: '72h', hours: 72 },
								{ label: '7d', hours: 168 },
								{ label: 'None', hours: null }
							] as opt (opt.label)}
								<button
									type="button"
									onclick={() => (vouchTtlHours = opt.hours)}
									class={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-xs transition-colors ${
										vouchTtlHours === opt.hours
											? 'border-primary bg-primary/15 font-semibold text-primary'
											: 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
									}`}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>

					<!-- Incoming Direct Requests -->
					{#if sessionStore.incomingVouchRequests.length === 0}
						<div class="space-y-1.5 rounded-2xl border border-dashed border-border p-6 text-center">
							<UserCheck class="mx-auto h-6 w-6 text-muted-foreground" />
							<p class="text-xs font-semibold text-foreground">No incoming vouch requests</p>
							<p class="text-xs text-muted-foreground">
								Share your invite link above — requests sent directly to you will appear here.
							</p>
						</div>
					{:else}
						<div class="space-y-2">
							{#each sessionStore.incomingVouchRequests as req (req.subjectPubkey)}
								<div class="space-y-2.5 rounded-2xl border border-border/75 bg-card/85 p-3.5">
									<div class="flex items-center justify-between gap-2">
										<div class="min-w-0">
											<p class="truncate text-sm font-semibold text-foreground">
												{req.requestedHandle ? `@${req.requestedHandle}` : 'Private handle'}
											</p>
											<p class="truncate font-mono text-xs text-muted-foreground">
												{truncatePk(req.subjectPubkey)}
											</p>
										</div>
										<span class="shrink-0 font-mono text-xs text-warning">
											{formatTimeRemaining(req.expiresAtMs, nowMs)} left
										</span>
									</div>
									<div class="flex gap-2">
										<Button
											type="button"
											size="sm"
											disabled={isVouchingSubject === req.subjectPubkey}
											onclick={() => handleApproveIncoming(req.subjectPubkey)}
											class="h-8 flex-1 cursor-pointer text-xs font-semibold"
										>
											<UserCheck class="mr-1.5 h-3.5 w-3.5" />
											{isVouchingSubject === req.subjectPubkey
												? 'Approving…'
												: 'Approve & Vouch'}
										</Button>
										<Button
											type="button"
											size="sm"
											variant="outline"
											disabled={isVouchingSubject === req.subjectPubkey}
											onclick={() => handleDeclineIncoming(req.subjectPubkey)}
											aria-label="Decline vouch request"
											class="h-8 cursor-pointer px-3 text-xs"
										>
											<X class="h-3.5 w-3.5" />
										</Button>
									</div>
								</div>
							{/each}
						</div>
					{/if}

					{#if lastIssuedCard}
						<div class="space-y-2 rounded-2xl border border-primary/40 bg-primary/10 p-3 text-xs">
							<div class="flex items-center justify-between gap-2">
								<span class="font-semibold text-foreground">Fallback VouchCard Ready</span>
								<button
									type="button"
									onclick={() => (lastIssuedCard = null)}
									class="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
								>
									Dismiss
								</button>
							</div>
							<p class="truncate font-mono text-xs text-muted-foreground">
								{lastIssuedCard.vouchCardToken}
							</p>
							<div class="flex gap-2">
								<Button
									type="button"
									size="sm"
									variant="secondary"
									onclick={() => copyText('vouch token', lastIssuedCard?.vouchCardToken ?? '')}
									class="h-7 flex-1 cursor-pointer text-xs"
								>
									<Copy class="mr-1 h-3 w-3" />
									Copy Token
								</Button>
								{#if lastIssuedInviteLink}
									<Button
										type="button"
										size="sm"
										variant="outline"
										onclick={() => copyText('offline vouch link', lastIssuedInviteLink)}
										class="h-7 flex-1 cursor-pointer text-xs"
									>
										<Link2 class="mr-1 h-3 w-3" />
										Copy Vouch Link
									</Button>
								{/if}
							</div>
						</div>
					{/if}
				{:else}
					<!-- Pending user: show active outgoing request -->
					{@const req = sessionStore.pendingVouchRequest}
					<div class="space-y-3 rounded-2xl border border-warning/35 bg-warning/10 p-4 text-xs">
						<div class="flex items-center justify-between gap-2">
							<span class="inline-flex items-center gap-1.5 font-semibold text-foreground">
								<Clock class="h-4 w-4 text-warning" />
								{#if req?.voucherHandle}
									Waiting for @{req.voucherHandle}
								{:else if req?.voucherPubkey}
									Waiting for inviter vouch
								{:else if req?.isOpenPool}
									Posted to Open Requests
								{:else}
									Pending human vouch
								{/if}
							</span>
							{#if req}
								<span class="font-mono text-xs text-warning">
									{formatTimeRemaining(req.expiresAtMs, nowMs)} left
								</span>
							{/if}
						</div>

						<p class="leading-relaxed text-muted-foreground">
							{#if req?.voucherPubkey}
								Your direct vouch request was sent to {req.voucherHandle ? `@${req.voucherHandle}` : truncatePk(req.voucherPubkey)}. Full access unlocks automatically once approved.
							{:else if req?.isOpenPool}
								Your request is listed in the <span class="font-semibold text-foreground">Open Requests</span> tab where any admitted member can approve you.
							{:else}
								Head to the vouch screen to send your request to a member or post it to the Open Requests pool.
							{/if}
						</p>

						<div class="flex gap-2">
							<Button
								type="button"
								size="sm"
								variant="outline"
								disabled={sessionStore.isCheckingVouch}
								onclick={() => sessionStore.checkAndAutoCompleteVouch()}
								class="h-8 flex-1 cursor-pointer text-xs"
							>
								<RefreshCw class={`mr-1 h-3 w-3 ${sessionStore.isCheckingVouch ? 'animate-spin' : ''}`} />
								Check Relay
							</Button>
							<Button
								type="button"
								size="sm"
								onclick={() => sessionStore.setOnboardingStep('vouch')}
								class="h-8 cursor-pointer px-3 text-xs font-semibold"
							>
								Open Vouch
							</Button>
						</div>
					</div>
				{/if}
			</div>
		{:else}
			<!-- Tab 3: Open Requests (Network-wide unaddressed pool) -->
			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto pb-4">
				{#if sessionStore.isAdmitted}
					<div class="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/75 px-3.5 py-2.5 text-xs">
						<span class="text-muted-foreground">Vouch validity:</span>
						<div class="flex items-center gap-1">
							{#each [
								{ label: '24h', hours: 24 },
								{ label: '72h', hours: 72 },
								{ label: '7d', hours: 168 },
								{ label: 'None', hours: null }
							] as opt (opt.label)}
								<button
									type="button"
									onclick={() => (vouchTtlHours = opt.hours)}
									class={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-xs transition-colors ${
										vouchTtlHours === opt.hours
											? 'border-primary bg-primary/15 font-semibold text-primary'
											: 'border-border bg-background/60 text-muted-foreground hover:text-foreground'
									}`}
								>
									{opt.label}
								</button>
							{/each}
						</div>
					</div>
				{/if}

				{#if sessionStore.openVouchesError}
					<div class="space-y-2.5 rounded-2xl border border-border/80 bg-card/85 p-4 text-center text-xs">
						<p class="font-semibold text-foreground">Open Requests unavailable on this relay</p>
						<p class="text-muted-foreground">{sessionStore.openVouchesError}</p>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onclick={() => sessionStore.refreshOpenVouchRequests()}
							class="cursor-pointer text-xs"
						>
							Retry
						</Button>
					</div>
				{:else if sessionStore.isLoadingOpenVouches && sessionStore.openVouchRequests.length === 0}
					<div class="flex flex-col items-center justify-center gap-2.5 py-16 text-center">
						<RefreshCw class="h-5 w-5 animate-spin text-primary" />
						<p class="font-mono text-xs text-muted-foreground">Loading open requests…</p>
					</div>
				{:else if sessionStore.openVouchRequests.length === 0}
					<div class="space-y-1.5 rounded-2xl border border-dashed border-border p-6 text-center">
						<UserPlus class="mx-auto h-6 w-6 text-muted-foreground" />
						<p class="text-xs font-semibold text-foreground">No open vouch requests right now</p>
						<p class="text-xs text-muted-foreground">
							New members who join without an invite link appear here for anyone admitted to vouch.
						</p>
					</div>
				{:else}
					<div class="space-y-2">
						{#each sessionStore.openVouchRequests as req (req.subjectPubkey)}
							{@const isMine =
								myPubkeyHex.length > 0 &&
								pubkeyToHex(req.subjectPubkey) === myPubkeyHex}
							<div class="space-y-2.5 rounded-2xl border border-border/75 bg-card/85 p-3.5">
								<div class="flex items-center justify-between gap-2">
									<div class="min-w-0">
										<div class="flex flex-wrap items-center gap-1.5">
											<p class="truncate text-sm font-semibold text-foreground">
												{req.requestedHandle ? `@${req.requestedHandle}` : 'Private handle'}
											</p>
											{#if isMine}
												<Badge variant="secondary" class="px-1.5 py-0 text-xs">
													You
												</Badge>
											{/if}
										</div>
										<p class="truncate font-mono text-xs text-muted-foreground">
											{truncatePk(req.subjectPubkey)}
										</p>
									</div>
									<span class="shrink-0 font-mono text-xs text-warning">
										{formatTimeRemaining(req.expiresAtMs, nowMs)} left
									</span>
								</div>

								{#if isMine}
									<div class="flex justify-end">
										<Button
											type="button"
											size="sm"
											variant="outline"
											disabled={isWithdrawingOpen}
											onclick={handleWithdrawOpen}
											class="h-8 cursor-pointer px-3 text-xs"
										>
											<X class="mr-1 h-3.5 w-3.5" />
											{isWithdrawingOpen ? 'Withdrawing…' : 'Withdraw'}
										</Button>
									</div>
								{:else if sessionStore.isAdmitted}
									<Button
										type="button"
										size="sm"
										disabled={isVouchingSubject === req.subjectPubkey}
										onclick={() => handleApproveOpen(req.subjectPubkey)}
										class="h-8 w-full cursor-pointer text-xs font-semibold"
									>
										<UserCheck class="mr-1.5 h-3.5 w-3.5" />
										{isVouchingSubject === req.subjectPubkey
											? 'Approving…'
											: 'Approve & Vouch'}
									</Button>
								{/if}
							</div>
						{/each}
					</div>

					{#if lastIssuedCard && sessionStore.isAdmitted}
						<div class="space-y-2 rounded-2xl border border-primary/40 bg-primary/10 p-3 text-xs">
							<div class="flex items-center justify-between gap-2">
								<span class="font-semibold text-foreground">Fallback VouchCard Ready</span>
								<button
									type="button"
									onclick={() => (lastIssuedCard = null)}
									class="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
								>
									Dismiss
								</button>
							</div>
							<p class="truncate font-mono text-xs text-muted-foreground">
								{lastIssuedCard.vouchCardToken}
							</p>
							<div class="flex gap-2">
								<Button
									type="button"
									size="sm"
									variant="secondary"
									onclick={() => copyText('vouch token', lastIssuedCard?.vouchCardToken ?? '')}
									class="h-7 flex-1 cursor-pointer text-xs"
								>
									<Copy class="mr-1 h-3 w-3" />
									Copy Token
								</Button>
								{#if lastIssuedInviteLink}
									<Button
										type="button"
										size="sm"
										variant="outline"
										onclick={() => copyText('offline vouch link', lastIssuedInviteLink)}
										class="h-7 flex-1 cursor-pointer text-xs"
									>
										<Link2 class="mr-1 h-3 w-3" />
										Copy Vouch Link
									</Button>
								{/if}
							</div>
						</div>
					{/if}
				{/if}
			</div>
		{/if}
	{:else}
		{@const isMe = myPubkeyHex.length > 0 && selectedUser.userPubkeyHex === myPubkeyHex}
		{@const isGenesis = rootPubkeyHex.length > 0 && selectedUser.userPubkeyHex === rootPubkeyHex}
		{@const username = displayUsername(selectedUser)}
		{@const showDisplayName =
			selectedUser.displayName.length > 0 &&
			selectedUser.displayName.toLowerCase() !== username.toLowerCase()}
		{@const joinedDate = formatJoinedDate(selectedUser.createdAtMs)}

		<!-- Profile Detail Header -->
		<header class="flex items-center justify-between gap-2 pb-3">
			<Button
				type="button"
				size="sm"
				variant="ghost"
				onclick={closeUserProfile}
				class="-ml-2 h-8 cursor-pointer px-2 text-xs font-semibold"
			>
				<ArrowLeft class="mr-1.5 h-3.5 w-3.5" />
				Back to Users
			</Button>

			<Button
				type="button"
				size="icon-sm"
				variant="outline"
				disabled={isLoadingProfile}
				onclick={() => selectedUser && openUserProfile(selectedUser)}
				aria-label="Refresh user profile"
				class="cursor-pointer"
			>
				<RefreshCw class={`h-3.5 w-3.5 ${isLoadingProfile ? 'animate-spin' : ''}`} />
			</Button>
		</header>

		<!-- Scrollable Profile Detail Body -->
		<div class="min-h-0 flex-1 space-y-3 overflow-y-auto pb-4">
			<!-- Identity Card -->
			<div class="space-y-3 rounded-2xl border border-border/80 bg-card/85 p-4">
				<div class="flex items-start gap-3">
					<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 font-heading text-lg font-bold text-primary">
						{username.slice(0, 1).toUpperCase()}
					</div>

					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center gap-1.5">
							<h2 class="truncate font-heading text-lg font-bold tracking-tight">
								@{username}
							</h2>
							{#if isMe}
								<Badge variant="secondary" class="px-1.5 py-0 text-xs">
									You
								</Badge>
							{/if}
							{#if isGenesis}
								<Badge variant="outline" class="border-primary/40 px-1.5 py-0 text-xs text-primary">
									<ShieldCheck class="mr-0.5 h-2.5 w-2.5" />
									Genesis
								</Badge>
							{/if}
						</div>

						{#if showDisplayName}
							<p class="truncate text-xs font-medium text-foreground/90">
								{selectedUser.displayName}
							</p>
						{/if}

						<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
							<span class="inline-flex items-center gap-1 text-primary">
								<Globe class="h-3 w-3" />
								Public Handle
							</span>
							{#if joinedDate}
								<span>· Joined {joinedDate}</span>
							{/if}
						</div>

						{#if !isGenesis && (isLoadingVouchInfo || vouchedBy)}
							<div class="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
								<UserCheck class="h-3 w-3 shrink-0 text-primary" />
								<span>Vouched by</span>
								{#if isLoadingVouchInfo}
									<span class="font-mono text-xs">…</span>
								{:else if vouchedBy?.isGenesis}
									<button
										type="button"
										onclick={() => vouchedBy?.directoryUser && openUserProfile(vouchedBy.directoryUser)}
										class={vouchedBy.directoryUser
											? 'cursor-pointer font-semibold text-primary hover:underline'
											: 'font-semibold text-primary'}
									>
										@araliya
									</button>
									<Badge variant="outline" class="border-primary/40 px-1.5 py-0 text-[11px] text-primary">
										Genesis
									</Badge>
								{:else if vouchedBy?.handle && vouchedBy.directoryUser}
									<button
										type="button"
										onclick={() => vouchedBy?.directoryUser && openUserProfile(vouchedBy.directoryUser)}
										class="cursor-pointer font-semibold text-primary hover:underline"
									>
										@{vouchedBy.handle}
									</button>
								{:else if vouchedBy}
									<span class="font-mono text-foreground/90">
										{truncatePk(vouchedBy.pubkeyHex)}
									</span>
								{/if}
							</div>
						{/if}
					</div>
				</div>

				<div class="flex gap-2">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onclick={() => selectedUser && copyText('handle', `@${displayUsername(selectedUser)}`)}
						class="h-8 flex-1 cursor-pointer text-xs"
					>
						<Copy class="mr-1.5 h-3 w-3" />
						Copy @handle
					</Button>
					<Button
						type="button"
						size="sm"
						variant="outline"
						onclick={() => selectedUser && copyText('public key', selectedUser.userPubkeyHex)}
						class="h-8 flex-1 cursor-pointer text-xs"
					>
						<KeyRound class="mr-1.5 h-3 w-3" />
						Copy Pubkey
					</Button>
				</div>

				<Separator />

				<div class="space-y-1">
					<p class="font-mono text-xs uppercase tracking-wider text-muted-foreground">
						Public Key
					</p>
					<p class="rounded-lg border border-border/70 bg-background/70 p-2.5 font-mono text-xs break-all text-foreground/90">
						{selectedUser.userPubkeyHex}
					</p>
				</div>
			</div>

			<!-- Public Profile Fields Card -->
			<div class="space-y-2.5 rounded-2xl border border-border/80 bg-card/85 p-4">
				<div class="flex items-center gap-2 text-xs font-semibold text-foreground">
					<User class="h-4 w-4 text-primary" />
					Public Profile Fields
				</div>

				{#if isLoadingProfile}
					<div class="flex items-center gap-2 py-2 text-xs text-muted-foreground">
						<RefreshCw class="h-3.5 w-3.5 animate-spin text-primary" />
						Loading public profile…
					</div>
				{:else if profileError}
					<p class="text-xs text-destructive">{profileError}</p>
				{:else if visiblePublicFields.length === 0}
					<p class="text-xs text-muted-foreground">
						No additional public profile fields shared.
					</p>
				{:else}
					<div class="space-y-2">
						{#each visiblePublicFields as field (field.key)}
							<div class="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-xs">
								<span class="text-muted-foreground">{field.label}</span>
								<span class="truncate font-medium text-foreground">{field.value}</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Public Questions Authored Card -->
			<div class="space-y-2.5 rounded-2xl border border-border/80 bg-card/85 p-4">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2 text-xs font-semibold text-foreground">
						<HelpCircle class="h-4 w-4 text-primary" />
						Public Questions Authored
					</div>
					<Badge variant="outline" class="font-mono text-xs">
						{selectedUserQuestions.length}
					</Badge>
				</div>

				{#if selectedUserQuestions.length === 0}
					<p class="text-xs text-muted-foreground">
						No public questions posted yet.
					</p>
				{:else}
					<div class="space-y-2">
						{#each selectedUserQuestions as q (q.cid)}
							<div class="space-y-1.5 rounded-xl border border-border/70 bg-background/60 p-3">
								<p class="text-xs font-medium leading-snug text-foreground">
									{q.text}
								</p>
								<p class="font-mono text-xs text-muted-foreground">
									{totalQuestionResponses(q)} public {totalQuestionResponses(q) === 1 ? 'response' : 'responses'}
								</p>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
