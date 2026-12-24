<script lang="ts">
	import { onMount } from 'svelte';
	import { Check } from 'lucide-svelte';
	import { sessionStore } from '$lib/stores/session.svelte';
	import { getIntroContext } from '../../intro-context.svelte';
	import ExplainerFrame from '../ExplainerFrame.svelte';

	const intro = getIntroContext();
	let subIndex = $state(0);

	let custodyMode = $derived<'browser-encrypted' | 'manual-no-store'>(
		sessionStore.custodyMode === 'manual-no-store' ? 'manual-no-store' : 'browser-encrypted'
	);

	onMount(() => {
		intro.markExplainerVisited('pki');
	});

	function selectCustody(mode: 'browser-encrypted' | 'manual-no-store') {
		sessionStore.setPreferredCustodyMode(mode, true);
	}
</script>

<ExplainerFrame slideCount={2} bind:subIndex>
	{#if subIndex === 0}
		<!-- 4a.1: Simple PKI Explainer -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-medium tracking-[0.22em] text-primary uppercase">
					Public Key Infrastructure · 1 / 2
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-foreground">
					Your identity is math, not a company account.
				</h2>
			</div>

			<!-- Inline SVG: Public Lock on Network vs Secret Key on Device -->
			<div class="mx-auto w-full max-w-[360px]">
				<svg
					viewBox="0 0 360 150"
					class="h-auto w-full overflow-visible"
					role="img"
					aria-label="Diagram comparing your shareable public key on the network and your private secret key on your device"
				>
					<rect x="20" y="25" width="130" height="100" rx="16" fill="var(--card)" stroke="var(--primary)" stroke-opacity="0.7" stroke-width="1.6" />
					<text x="85" y="48" text-anchor="middle" fill="var(--primary)" font-size="10" font-family="JetBrains Mono, monospace">OPEN NETWORK</text>
					<g transform="translate(85, 84)">
						<circle r="20" fill="var(--secondary)" stroke="var(--primary)" stroke-width="1.75" />
						<rect x="-7" y="-2" width="14" height="11" rx="2.5" fill="var(--primary)" />
						<path d="M-4 -2 V-6 A4 4 0 0 1 4 -6 V-2" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" />
					</g>
					<text x="85" y="117" text-anchor="middle" fill="var(--foreground)" font-size="9.5">Public Key (Shareable)</text>

					<line x1="156" y1="75" x2="204" y2="75" stroke="var(--info)" stroke-opacity="0.75" stroke-width="1.8" stroke-dasharray="4 4" />
					<polygon points="154,75 162,71 162,79" fill="var(--info)" />
					<text x="180" y="66" text-anchor="middle" fill="var(--info)" font-size="8.5" font-family="JetBrains Mono, monospace">signs</text>

					<rect x="210" y="25" width="130" height="100" rx="16" fill="var(--card)" stroke="var(--accent)" stroke-opacity="0.75" stroke-width="1.6" />
					<text x="275" y="48" text-anchor="middle" fill="var(--accent)" font-size="10" font-family="JetBrains Mono, monospace">YOUR DEVICE</text>
					<g transform="translate(275, 84)">
						<circle r="20" fill="var(--secondary)" stroke="var(--accent)" stroke-width="1.75" />
						<circle cx="-4" cy="0" r="4.5" fill="none" stroke="var(--accent)" stroke-width="1.8" />
						<path d="M0.5 0 H9 M6 0 V3.5 M9 0 V2.5" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" />
					</g>
					<text x="275" y="117" text-anchor="middle" fill="var(--foreground)" font-size="9.5">Secret Key (Only You)</text>
				</svg>
			</div>

			<div class="grid gap-3">
				<div class="rounded-2xl border border-primary/30 bg-card/95 p-4">
					<p class="text-sm font-semibold text-primary">Public Key</p>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
						Your shareable address on the network so anyone can verify what you sign.
					</p>
				</div>
				<div class="rounded-2xl border border-accent/30 bg-card/95 p-4">
					<p class="text-sm font-semibold text-accent">Secret (Private) Key</p>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
						Stays only with you — signs your actions and decrypts your private data locally.
					</p>
				</div>
				<div class="rounded-2xl border border-border bg-card/95 p-4">
					<p class="text-sm font-semibold text-foreground">No central gatekeeper</p>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
						No company holds your password or can lock you out.
					</p>
				</div>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3 pt-2">
				<a
					href="/intro/tools"
					class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
				>
					← Back to Tools
				</a>
				<button
					type="button"
					onclick={() => (subIndex = 1)}
					class="cursor-pointer rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 sm:text-sm"
				>
					Next: Choose how to save your secret key →
				</button>
			</div>
		</div>
	{:else}
		<!-- 4a.2: Secret Key Storage Choice -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-medium tracking-[0.22em] text-primary uppercase">
					Public Key Infrastructure · 2 / 2
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-foreground">
					How do you want to save your secret key?
				</h2>
				<p class="text-xs text-muted-foreground sm:text-sm">
					Your choice here configures the identity setup screen next.
				</p>
			</div>

			<div class="space-y-3">
				<button
					type="button"
					onclick={() => selectCustody('browser-encrypted')}
					class={`flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
						custodyMode === 'browser-encrypted'
							? 'border-primary bg-primary/10 ring-1 ring-primary'
							: 'border-border bg-card/90 hover:border-primary/60'
					}`}
				>
					<span
						class={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
							custodyMode === 'browser-encrypted'
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-foreground/35'
						}`}
					>
						{#if custodyMode === 'browser-encrypted'}
							<Check class="h-3.5 w-3.5" />
						{/if}
					</span>
					<div class="space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-sm font-semibold text-foreground">
								Encrypt in this browser with a local password
							</span>
							<span class="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
								Recommended
							</span>
						</div>
						<p class="text-xs leading-relaxed text-muted-foreground">
							Locked on this device with a password you choose. Fast unlock whenever you return.
						</p>
					</div>
				</button>

				<button
					type="button"
					onclick={() => selectCustody('manual-no-store')}
					class={`flex w-full cursor-pointer items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
						custodyMode === 'manual-no-store'
							? 'border-accent bg-accent/10 ring-1 ring-accent'
							: 'border-border bg-card/90 hover:border-accent/60'
					}`}
				>
					<span
						class={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
							custodyMode === 'manual-no-store'
								? 'border-accent bg-accent text-accent-foreground'
								: 'border-foreground/35'
						}`}
					>
						{#if custodyMode === 'manual-no-store'}
							<Check class="h-3.5 w-3.5" />
						{/if}
					</span>
					<div class="space-y-1">
						<span class="text-sm font-semibold text-foreground">
							Save manually / Password manager
						</span>
						<p class="text-xs leading-relaxed text-muted-foreground">
							Never written to browser storage. Copy your key to a password manager or offline backup and paste it each session.
						</p>
					</div>
				</button>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-2.5 pt-2">
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={() => (subIndex = 0)}
						class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						← Back
					</button>
					<a
						href="/intro/tools"
						class="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-secondary"
					>
						Back to Tools
					</a>
				</div>
				<button
					type="button"
					onclick={() => intro.handleSignup()}
					class="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
				>
					Join →
				</button>
			</div>
		</div>
	{/if}
</ExplainerFrame>
