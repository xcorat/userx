<script lang="ts">
	import { Building2, Sprout } from 'lucide-svelte';
	import ExplainerFrame from '../ExplainerFrame.svelte';
	import ExplainerFooter from '../ExplainerFooter.svelte';

	let subIndex = $state(0);
</script>

<ExplainerFrame topic="pki" slideCount={2} bind:subIndex>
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

			<ExplainerFooter
				nextLabel="Next: Two ways to hold your key →"
				onNext={() => (subIndex = 1)}
			/>
		</div>
	{:else}
		<!-- 4a.2: Overview of the Two Join Options -->
		<div class="space-y-5">
			<div class="space-y-2 text-center">
				<p class="font-mono text-xs font-medium tracking-[0.22em] text-primary uppercase">
					Public Key Infrastructure · 2 / 2
				</p>
				<h2 class="font-serif-hero text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.12] font-semibold text-foreground">
					Two ways to hold your key
				</h2>
				<p class="text-xs text-muted-foreground sm:text-sm">
					We never store secret keys in browser <span class="font-mono">localStorage</span>. When you tap Join, pick the approach that fits you.
				</p>
			</div>

			<div class="space-y-3">
				<div class="rounded-2xl border border-[#2c6b52] bg-[#0e261d] p-4 text-left text-[#ecfdf5]">
					<div class="flex flex-wrap items-center gap-2">
						<Sprout class="h-4 w-4 text-[#34d399]" />
						<span class="text-sm font-semibold">Classic P2P (Fully User-Owned)</span>
						<span class="rounded-full bg-[#163a2c] px-2 py-0.5 font-mono text-[11px] text-[#6ee7b7]">
							Recommended
						</span>
					</div>
					<p class="mt-1.5 text-xs leading-relaxed text-[#bce6d4]">
						Generate your keypair locally in memory, save your recovery key in a password manager or offline backup, and paste it whenever you return. Zero account server required.
					</p>
				</div>

				<div class="rounded-2xl border border-[#2b4d8c] bg-[#0d1b36] p-4 text-left text-[#e8f0ff]">
					<div class="flex flex-wrap items-center gap-2">
						<Building2 class="h-4 w-4 text-[#60a5fa]" />
						<span class="text-sm font-semibold">Federated Non-Custodial Vault</span>
						<span class="rounded-full bg-[#172e59] px-2 py-0.5 font-mono text-[11px] text-[#93c5fd]">
							Centralized · Optional
						</span>
					</div>
					<p class="mt-1.5 text-xs leading-relaxed text-[#b8cceb]">
						When enabled by your relay, store an encrypted copy of your key vault unlocked by a Passkey, OPAQUE password, email magic link, or social sign-in. Your key still decrypts only on your device.
					</p>
				</div>
			</div>

			<ExplainerFooter onBack={() => (subIndex = 0)} showToolsLink />
		</div>
	{/if}
</ExplainerFrame>
