<svg
	viewBox="0 0 400 280"
	class="h-auto max-h-[20dvh] w-full overflow-visible sm:max-h-[25dvh]"
	role="img"
	aria-label="Illustration of peer-to-peer nodes with personal cryptographic keys forming a resilient mesh"
>
	<g stroke-linecap="round" fill="none">
		<line x1="90" y1="90" x2="200" y2="55" stroke="var(--illus-green)" stroke-opacity="0.7" stroke-width="2" class="mesh-flow" />
		<line x1="200" y1="55" x2="310" y2="95" stroke="var(--illus-earth)" stroke-opacity="0.7" stroke-width="2" class="mesh-flow-reverse" />
		<line x1="90" y1="90" x2="120" y2="205" stroke="var(--illus-blue)" stroke-opacity="0.7" stroke-width="2" class="mesh-flow-reverse" />
		<line x1="310" y1="95" x2="280" y2="205" stroke="var(--illus-green)" stroke-opacity="0.7" stroke-width="2" class="mesh-flow" />
		<line x1="120" y1="205" x2="280" y2="205" stroke="var(--illus-earth)" stroke-opacity="0.7" stroke-width="2" class="mesh-flow" />
		<line x1="90" y1="90" x2="280" y2="205" stroke="var(--illus-blue)" stroke-opacity="0.45" stroke-width="1.5" class="mesh-flow" />
		<line x1="310" y1="95" x2="120" y2="205" stroke="var(--illus-blue)" stroke-opacity="0.45" stroke-width="1.5" class="mesh-flow-reverse" />
		<line x1="200" y1="55" x2="120" y2="205" stroke="var(--illus-green)" stroke-opacity="0.45" stroke-width="1.5" class="mesh-flow" />
		<line x1="200" y1="55" x2="280" y2="205" stroke="var(--illus-green)" stroke-opacity="0.45" stroke-width="1.5" class="mesh-flow-reverse" />
	</g>

	<!-- Top Center Node (Your Node with Lock) -->
	<g transform="translate(200, 55)">
		<circle r="28" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
		<circle r="35" fill="none" stroke="var(--accent)" stroke-opacity="0.3" stroke-width="1.5" class="peer-core" />
		<rect x="-8" y="-3" width="16" height="12" rx="3" fill="var(--accent)" />
		<path d="M-4.5 -3 V-7.5 A4.5 4.5 0 0 1 4.5 -7.5 V-3" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" />
		<circle cx="0" cy="3" r="1.8" fill="var(--card)" />
	</g>

	<g transform="translate(90, 90)">
		<circle r="20" fill="var(--secondary)" stroke="var(--primary)" stroke-width="2" />
		<circle r="7" fill="var(--primary)" class="peer-core-2" />
	</g>

	<g transform="translate(310, 95)">
		<circle r="20" fill="var(--secondary)" stroke="var(--info)" stroke-width="2" />
		<circle r="7" fill="var(--info)" class="peer-core" />
	</g>

	<g transform="translate(120, 205)">
		<circle r="22" fill="var(--card)" stroke="var(--info)" stroke-width="2" />
		<polygon points="0,-8 8,-3 8,5 0,10 -8,5 -8,-3" fill="none" stroke="var(--foreground)" stroke-width="1.6" />
		<polyline points="-8,-3 0,2 8,-3" fill="none" stroke="var(--foreground)" stroke-width="1.4" />
		<line x1="0" y1="2" x2="0" y2="10" stroke="var(--foreground)" stroke-width="1.4" />
	</g>

	<g transform="translate(280, 205)">
		<circle r="22" fill="var(--card)" stroke="var(--primary)" stroke-width="2" />
		<circle cx="-3" cy="0" r="4.5" fill="none" stroke="var(--accent)" stroke-width="1.8" />
		<path d="M1.5 0 H9 M6.5 0 V3.5 M9 0 V2.5" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" />
	</g>

	<g transform="translate(200, 146)">
		<rect x="-46" y="-12" width="92" height="24" rx="12" fill="var(--card)" fill-opacity="0.96" stroke="var(--foreground)" stroke-opacity="0.35" />
		<text x="0" y="4" text-anchor="middle" fill="var(--foreground)" font-family="JetBrains Mono, monospace" font-size="10">araliya-net</text>
	</g>
</svg>

<style>
	@keyframes dashFlow {
		to {
			stroke-dashoffset: -48;
		}
	}

	@keyframes nodeGlow {
		0%,
		100% {
			opacity: 0.65;
			transform: scale(1);
		}
		50% {
			opacity: 1;
			transform: scale(1.12);
		}
	}

	.mesh-flow {
		stroke-dasharray: 6 10;
		animation: dashFlow 2.6s linear infinite;
	}

	.mesh-flow-reverse {
		stroke-dasharray: 5 11;
		animation: dashFlow 3.2s linear infinite reverse;
	}

	.peer-core {
		transform-box: fill-box;
		transform-origin: center;
		animation: nodeGlow 3.6s ease-in-out infinite;
	}

	.peer-core-2 {
		transform-box: fill-box;
		transform-origin: center;
		animation: nodeGlow 4.1s ease-in-out 1.2s infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.mesh-flow,
		.mesh-flow-reverse,
		.peer-core,
		.peer-core-2 {
			animation: none;
		}
	}
</style>
