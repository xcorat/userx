<script lang="ts">
	import { pubkeyToHex } from '$lib/services/araliya.service';
	import type { VouchInspection } from '$lib/types';
	import { copyToClipboard } from '$lib/utils';
	import VouchTokenForm from '$lib/components/vouch/VouchTokenForm.svelte';
	import { Button } from '$lib/components/ui/button';
	import { toast } from 'svelte-sonner';
	import { Copy, RefreshCw, Send, Terminal } from 'lucide-svelte';

	interface Props {
		pubkey: string;
		relayEndpoint?: string;
		isCheckingRelay: boolean;
		onCheckRelay: () => void;
		onApplyToken: (info: VouchInspection) => void | Promise<void>;
	}

	let { pubkey, relayEndpoint, isCheckingRelay, onCheckRelay, onApplyToken }: Props = $props();

	let showMaintainerRequest = $state(false);

	function buildVouchRequestPayload(pk: string): string {
		return JSON.stringify(
			{
				type: 'araliya-vouch-request/v1',
				subject_pubkey: pk,
				subject_pubkey_hex: pubkeyToHex(pk),
				relay_endpoint: relayEndpoint || undefined
			},
			null,
			2
		);
	}

	function buildGenesisCurl(pk: string): string {
		return `curl -s -X POST http://127.0.0.1:8080/genesis/vouch -H 'Content-Type: application/json' -d '{"subject_pubkey":"${pk}","ttl_secs":86400}'`;
	}

	async function handleSendVouchRequest() {
		showMaintainerRequest = true;
		if (!pubkey) return;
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
	<p class="text-xs leading-relaxed text-muted-foreground">
		Paste a vouch token if you have one, or share your public key with an existing member:
	</p>
	<p class="text-xs leading-relaxed text-muted-foreground">
		Without a specific inviter, sharing this payload does not create a relay-side request;
		an existing member or maintainer must act on it.
	</p>

	<VouchTokenForm inputId="vouch-paste-input" onApplied={onApplyToken} />

	<div class="flex gap-2 border-t border-border/60 pt-2.5">
		<Button
			type="button"
			variant="outline"
			onclick={handleSendVouchRequest}
			class="h-9 flex-1 cursor-pointer text-xs"
		>
			<Send class="mr-1.5 h-3.5 w-3.5 text-primary" />
			Share Request Payload
		</Button>
		<Button
			type="button"
			variant="outline"
			disabled={isCheckingRelay}
			onclick={onCheckRelay}
			class="h-9 cursor-pointer px-3 text-xs"
		>
			<RefreshCw class={`h-3.5 w-3.5 ${isCheckingRelay ? 'animate-spin' : ''}`} />
		</Button>
	</div>

	{#if showMaintainerRequest && pubkey}
		<div class="space-y-2 rounded-xl border border-border/70 bg-background/75 p-3 text-xs">
			<div class="flex items-center justify-between gap-2">
				<span class="flex items-center gap-1.5 font-semibold text-foreground">
					<Terminal class="h-3.5 w-3.5 text-primary" />
					Your Vouch Request Details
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
