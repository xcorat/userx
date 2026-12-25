<script lang="ts">
	import { araliyaService, pubkeyToHex } from '$lib/services/araliya.service';
	import { sessionStore } from '$lib/stores/session.svelte';
	import type { VouchInspection } from '$lib/types';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { toast } from 'svelte-sonner';
	import { ShieldCheck } from 'lucide-svelte';

	interface Props {
		inputId?: string;
		label?: string;
		buttonLabel?: string;
		busyLabel?: string;
		compact?: boolean;
		onApplied: (info: VouchInspection) => void | Promise<void>;
	}

	let {
		inputId = 'vouch-token-input',
		label = 'Vouch Token or JSON',
		buttonLabel = 'Apply Vouch Token',
		busyLabel = 'Verifying…',
		compact = false,
		onApplied
	}: Props = $props();

	let vouchPasteInput = $state('');
	let isApplying = $state(false);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const trimmed = vouchPasteInput.trim();
		if (!trimmed) return;

		isApplying = true;
		try {
			const info = await araliyaService.inspectVouchTokenAsync(trimmed);
			if (!info.validFormat) {
				toast.error(info.error ?? 'Invalid vouch token');
				return;
			}
			if (info.isValid === false) {
				toast.error('This vouch token has an invalid signature.');
				return;
			}
			if (info.isExpired) {
				toast.error('This vouch token has expired');
				return;
			}
			if (!info.subjectPubkey) {
				toast.error('This vouch token is not bound to a public key.');
				return;
			}
			const pubkey = sessionStore.identity?.userPubkey;
			if (!pubkey) {
				toast.error('Unlock or create an identity before applying a vouch token.');
				return;
			}
			if (pubkeyToHex(info.subjectPubkey) !== pubkeyToHex(pubkey)) {
				toast.error('This vouch token belongs to a different public key.');
				return;
			}
			vouchPasteInput = '';
			await onApplied(info);
		} finally {
			isApplying = false;
		}
	}
</script>

<form onsubmit={handleSubmit} class={compact ? 'space-y-2' : 'space-y-2.5'}>
	<div class="space-y-1">
		<Label for={inputId} class="text-xs">{label}</Label>
		<Input
			id={inputId}
			bind:value={vouchPasteInput}
			placeholder="araliya-vouch-card:v1:..."
			autocapitalize="none"
			autocomplete="off"
			class={`bg-background/70 font-mono text-xs ${compact ? 'h-9' : 'h-10'}`}
		/>
	</div>
	<Button
		type="submit"
		variant="secondary"
		size={compact ? 'sm' : 'default'}
		disabled={isApplying}
		class={`w-full cursor-pointer text-xs ${compact ? 'h-8' : 'h-9 font-semibold'}`}
	>
		<ShieldCheck class="mr-1.5 h-3.5 w-3.5" />
		{isApplying ? busyLabel : buttonLabel}
	</Button>
</form>
