<script lang="ts">
	import { pubkeyToHex } from '$lib/services/araliya.service';
	import type { DirectoryUser, VouchInspection } from '$lib/types';
	import { copyToClipboard } from '$lib/utils';
	import VouchTokenForm from '$lib/components/vouch/VouchTokenForm.svelte';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { toast } from 'svelte-sonner';
	import { Copy, KeyRound, RefreshCw, Send, Share2, Terminal } from 'lucide-svelte';

	interface Props {
		pubkey: string;
		relayEndpoint?: string;
		requestedHandle: string | null;
		recipientInput: string;
		resolvedInviterHandle?: string | null;
		suggestedMembers: DirectoryUser[];
		recipientError: string | null;
		isSendingRequest: boolean;
		isCheckingRelay: boolean;
		canCancelChange?: boolean;
		onSelectMember: (member: DirectoryUser) => void;
		onSendRequest: () => void | Promise<void>;
		onCancelChange?: () => void;
		onCheckRelay: () => void;
		onApplyToken: (info: VouchInspection) => void | Promise<void>;
	}

	let {
		pubkey,
		relayEndpoint,
		requestedHandle,
		recipientInput = $bindable(),
		resolvedInviterHandle = null,
		suggestedMembers,
		recipientError,
		isSendingRequest,
		isCheckingRelay,
		canCancelChange = false,
		onSelectMember,
		onSendRequest,
		onCancelChange,
		onCheckRelay,
		onApplyToken
	}: Props = $props();

	let showMaintainerRequest = $state(false);
	let showTokenPaste = $state(false);

	let filteredMembers = $derived.by(() => {
		const raw = recipientInput.trim().replace(/^@+/, '').toLowerCase();
		if (!raw || /^[0-9a-f]{24,}$/.test(raw) || raw.startsWith('ed25519:')) {
			return suggestedMembers;
		}
		const matches = suggestedMembers.filter((m) =>
			m.username.toLowerCase().includes(raw)
		);
		return matches.length > 0 ? matches : suggestedMembers;
	});

	function buildVouchRequestPayload(pk: string): string {
		return JSON.stringify(
			{
				type: 'araliya-vouch-request/v1',
				subject_pubkey: pk,
				subject_pubkey_hex: pubkeyToHex(pk),
				requested_handle: requestedHandle || undefined,
				relay_endpoint: relayEndpoint || undefined
			},
			null,
			2
		);
	}

	function buildGenesisCurl(pk: string): string {
		return `curl -s -X POST http://127.0.0.1:8080/genesis/vouch -H 'Content-Type: application/json' -d '{"subject_pubkey":"${pk}","ttl_secs":86400}'`;
	}

	async function handleShareOfflineCard() {
		showMaintainerRequest = !showMaintainerRequest;
		if (!showMaintainerRequest || !pubkey) return;
		const copied = await copyToClipboard('vouch request payload', buildVouchRequestPayload(pubkey), {
			successMessage: 'Copied vouch request payload with your Public Key',
			errorMessage: 'Share the vouch request payload below with an existing member'
		});
		if (!copied) {
			toast.info('Share the vouch request payload below with an existing member');
		}
	}
</script>

<div class="space-y-3 rounded-2xl border border-border/80 bg-card/85 p-4">
	<div class="space-y-1.5">
		<div class="flex items-center justify-between gap-2">
			<Label for="vouch-recipient-input" class="text-xs font-semibold text-foreground">
				Ask an existing member to vouch for you
			</Label>
			{#if canCancelChange && onCancelChange}
				<button
					type="button"
					onclick={onCancelChange}
					class="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
				>
					Cancel
				</button>
			{/if}
		</div>

		{#if resolvedInviterHandle}
			<p class="text-xs text-muted-foreground">
				Invited by <span class="font-semibold text-primary">@{resolvedInviterHandle}</span> — pick your handle above, then send your vouch card.
			</p>
		{/if}

		<div class="flex gap-2">
			<Input
				id="vouch-recipient-input"
				bind:value={recipientInput}
				placeholder="@alice or member public key"
				autocapitalize="none"
				autocomplete="off"
				class="h-10 flex-1 bg-background/70 text-xs"
			/>
			<Button
				type="button"
				disabled={isSendingRequest}
				onclick={onSendRequest}
				class="h-10 shrink-0 cursor-pointer px-3.5 text-xs font-semibold"
			>
				<Send class="mr-1.5 h-3.5 w-3.5" />
				{isSendingRequest ? 'Sending…' : 'Send Vouch'}
			</Button>
		</div>

		{#if recipientError}
			<p class="text-xs text-destructive">{recipientError}</p>
		{/if}
	</div>

	{#if filteredMembers.length > 0}
		<div class="flex flex-wrap items-center gap-1.5">
			<span class="text-[11px] text-muted-foreground">Members:</span>
			{#each filteredMembers as member (member.userPubkeyHex)}
				{@const selected =
					recipientInput.trim().replace(/^@+/, '').toLowerCase() ===
					member.username.toLowerCase()}
				<button
					type="button"
					onclick={() => onSelectMember(member)}
					class={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
						selected
							? 'border-primary bg-primary/15 font-medium text-primary'
							: 'border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground'
					}`}
				>
					@{member.username}
				</button>
			{/each}
		</div>
	{/if}

	<div class="flex items-center gap-2 border-t border-border/60 pt-2.5">
		<Button
			type="button"
			variant="outline"
			size="sm"
			onclick={handleShareOfflineCard}
			class="h-8 flex-1 cursor-pointer text-xs"
		>
			<Share2 class="mr-1.5 h-3.5 w-3.5 text-primary" />
			Share Offline Card
		</Button>
		<Button
			type="button"
			variant="ghost"
			size="sm"
			onclick={() => (showTokenPaste = !showTokenPaste)}
			class="h-8 cursor-pointer px-2.5 text-xs text-muted-foreground hover:text-foreground"
		>
			<KeyRound class="mr-1.5 h-3.5 w-3.5" />
			{showTokenPaste ? 'Hide Token' : 'Paste Token'}
		</Button>
		<Button
			type="button"
			variant="outline"
			size="sm"
			disabled={isCheckingRelay}
			onclick={onCheckRelay}
			aria-label="Check approval status on relay"
			title="Check approval status on relay"
			class="h-8 cursor-pointer px-2.5 text-xs"
		>
			<RefreshCw class={`h-3.5 w-3.5 ${isCheckingRelay ? 'animate-spin' : ''}`} />
		</Button>
	</div>

	{#if showTokenPaste}
		<div class="border-t border-border/60 pt-3">
			<VouchTokenForm inputId="vouch-paste-input" compact onApplied={onApplyToken} />
		</div>
	{/if}

	{#if showMaintainerRequest && pubkey}
		<div class="space-y-2 rounded-xl border border-border/70 bg-background/75 p-3 text-xs">
			<div class="flex items-center justify-between gap-2">
				<span class="flex items-center gap-1.5 font-semibold text-foreground">
					<Terminal class="h-3.5 w-3.5 text-primary" />
					Offline Vouch Request Card
				</span>
				<button
					type="button"
					onclick={() => copyToClipboard('genesis curl command', buildGenesisCurl(pubkey))}
					class="inline-flex cursor-pointer items-center gap-1 text-xs text-primary hover:underline"
				>
					<Copy class="h-3 w-3" />
					Copy curl
				</button>
			</div>
			<p class="text-xs text-muted-foreground">
				Share your Public Key with an existing member (or relay maintainer) to vouch for you on the relay or mint an <span class="font-mono">araliya-vouch-card:v1</span>:
			</p>
			<div class="flex items-center justify-between gap-2 rounded-md bg-card px-2 py-1.5 font-mono text-xs">
				<span class="truncate text-foreground">{pubkey}</span>
				<button
					type="button"
					onclick={() => copyToClipboard('public key', pubkey)}
					class="shrink-0 cursor-pointer text-primary hover:underline"
				>
					Copy
				</button>
			</div>
		</div>
	{/if}
</div>
