<script lang="ts">
	import { pubkeyToHex } from '$lib/services/araliya.service';
	import { buildPseudonymousHandle, ledgerStore } from '$lib/stores/ledger.svelte';
	import { sessionStore } from '$lib/stores/session.svelte';

	interface Props {
		realName: string;
		realNamePublic: boolean;
		dob: string;
		dobPublic: boolean;
		pronouns: string;
		pronounsPublic: boolean;
	}

	let { realName, realNamePublic, dob, dobPublic, pronouns, pronounsPublic }: Props = $props();

	let pk8 = $derived.by(() => {
		const hex = pubkeyToHex(sessionStore.identity?.userPubkey ?? '');
		return hex ? hex.slice(0, 8) : '8f9a3c1e';
	});

	let publicProjectionJson = $derived.by(() => {
		const usernameField = ledgerStore.profile.username;
		const publicHandle =
			usernameField.visibility === 'public' && usernameField.value.trim()
				? usernameField.value.trim()
				: buildPseudonymousHandle(sessionStore.identity?.userPubkey ?? '', 8);

		const vouchedByLabel = sessionStore.isPendingVouch
			? sessionStore.pendingVouchRequest?.voucherHandle
				? `pending (@${sessionStore.pendingVouchRequest.voucherHandle})`
				: 'pending'
			: sessionStore.vouchedByHandle ?? sessionStore.pendingVouchInviter ?? 'araliya';

		const obj: Record<string, string> = {
			username: publicHandle,
			vouched_by: vouchedByLabel
		};
		if (realNamePublic && realName.trim()) obj.name = realName.trim();
		if (dobPublic && dob.trim()) obj.dob = dob.trim();
		if (pronounsPublic && pronouns.trim()) obj.pronouns = pronouns.trim();
		return JSON.stringify(obj);
	});

	let privateCipherPreview = $derived.by(() => {
		const priv: Record<string, string> = {};
		if (
			ledgerStore.profile.username.visibility === 'private' &&
			ledgerStore.profile.username.value.trim()
		) {
			priv.username = ledgerStore.profile.username.value.trim();
		}
		if (!realNamePublic && realName.trim()) priv.name = realName.trim();
		if (!dobPublic && dob.trim()) priv.dob = dob.trim();
		if (!pronounsPublic && pronouns.trim()) priv.pronouns = pronouns.trim();

		const src = JSON.stringify(priv);
		let h1 = 0x811c9dc5;
		let h2 = 0x9e3779b9;
		for (let i = 0; i < src.length; i += 1) {
			const c = src.charCodeAt(i);
			h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
			h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
		}
		const p1 = h1.toString(16).padStart(8, '0');
		const p2 = h2.toString(16).padStart(8, '0');
		return `0x${p1}${p2.slice(0, 4)}…${p2.slice(4)}`;
	});
</script>

<div class="space-y-1.5 rounded-2xl border border-border/80 bg-card/85 p-3">
	<p class="text-xs font-semibold text-foreground">
		How Your Data Looks on the Relay (Encrypted at Rest)
	</p>
	<pre class="overflow-x-auto rounded-lg bg-background/80 p-2.5 font-mono text-xs leading-relaxed text-muted-foreground">Namespace: araliya.{pk8}
├── /public  → {publicProjectionJson}
└── /private → 🔒 [{privateCipherPreview}]</pre>
</div>
