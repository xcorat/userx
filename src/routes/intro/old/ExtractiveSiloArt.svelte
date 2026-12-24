<svg
	viewBox="0 0 400 280"
	class="h-auto max-h-[33dvh] w-full overflow-visible"
	role="img"
	aria-label="Illustration of a centralized gated corporate silo extracting data and attention from users"
>
	<defs>
		<radialGradient id="corpCoreGlow" cx="50%" cy="46%" r="50%">
			<stop offset="0%" stop-color="#fee2e2" stop-opacity="0.78" />
			<stop offset="60%" stop-color="#dbeafe" stop-opacity="0.45" />
			<stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
		</radialGradient>
	</defs>

	<circle cx="200" cy="135" r="115" fill="url(#corpCoreGlow)" class="halo-pulse" />
	<circle
		cx="200"
		cy="135"
		r="96"
		fill="none"
		stroke="#2563eb"
		stroke-opacity="0.3"
		stroke-width="1.2"
		stroke-dasharray="4 7"
		class="spin-slow"
	/>

	<!-- Inward Extraction Streams -->
	<g stroke-linecap="round" fill="none">
		<line x1="68" y1="110" x2="156" y2="118" stroke="#dc2626" stroke-opacity="0.78" stroke-width="2" class="mesh-flow" />
		<line x1="332" y1="110" x2="244" y2="118" stroke="#2563eb" stroke-opacity="0.7" stroke-width="2" class="mesh-flow" />
		<line x1="96" y1="215" x2="162" y2="170" stroke="#2563eb" stroke-opacity="0.7" stroke-width="2" class="mesh-flow" />
		<line x1="304" y1="215" x2="238" y2="170" stroke="#dc2626" stroke-opacity="0.78" stroke-width="2" class="mesh-flow" />
	</g>

	<!-- Outer Users Outside the Gate -->
	<g class="human-bob-1" transform="translate(56, 108)">
		<circle r="16" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.8" />
		<circle cx="0" cy="-3" r="4.5" fill="#1e40af" />
		<path d="M-7 8 C-7 2, 7 2, 7 8" fill="#1e40af" />
	</g>
	<g class="human-bob-2" transform="translate(344, 108)">
		<circle r="16" fill="#ffffff" stroke="#2563eb" stroke-width="1.8" />
		<circle cx="0" cy="-3" r="4.5" fill="#dc2626" />
		<path d="M-7 8 C-7 2, 7 2, 7 8" fill="#dc2626" />
	</g>
	<g class="human-bob-3" transform="translate(88, 220)">
		<circle r="14" fill="#ffffff" stroke="#2563eb" stroke-width="1.7" />
		<circle cx="0" cy="-2.5" r="4" fill="#1e40af" />
		<path d="M-6 7 C-6 2, 6 2, 6 7" fill="#1e40af" />
	</g>
	<g class="human-bob-1" transform="translate(312, 220)">
		<circle r="14" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.7" />
		<circle cx="0" cy="-2.5" r="4" fill="#dc2626" />
		<path d="M-6 7 C-6 2, 6 2, 6 7" fill="#dc2626" />
	</g>

	<!-- Central Gated Corporate Silo -->
	<rect
		x="156"
		y="48"
		width="88"
		height="156"
		rx="14"
		fill="#ffffff"
		stroke="#1d4ed8"
		stroke-width="2.2"
	/>
	<!-- Rack Bars -->
	<rect x="172" y="68" width="56" height="9" rx="3" fill="#eff6ff" stroke="#2563eb" stroke-opacity="0.55" />
	<circle cx="179" cy="72.5" r="2.2" fill="#dc2626" />
	<rect x="172" y="85" width="56" height="9" rx="3" fill="#eff6ff" stroke="#2563eb" stroke-opacity="0.55" />
	<circle cx="179" cy="89.5" r="2.2" fill="#2563eb" />
	<rect x="172" y="102" width="56" height="9" rx="3" fill="#eff6ff" stroke="#2563eb" stroke-opacity="0.55" />
	<circle cx="179" cy="106.5" r="2.2" fill="#dc2626" />

	<!-- Locked Gate Emblem -->
	<g transform="translate(200, 154)">
		<circle r="22" fill="#ffffff" stroke="#dc2626" stroke-width="2" />
		<rect x="-8" y="-2" width="16" height="12" rx="2.5" fill="#dc2626" />
		<path
			d="M-4.5 -2 V-6.5 A4.5 4.5 0 0 1 4.5 -6.5 V-2"
			fill="none"
			stroke="#dc2626"
			stroke-width="2.2"
			stroke-linecap="round"
		/>
		<circle cx="0" cy="4" r="1.7" fill="#ffffff" />
	</g>

	<!-- Gate Barrier Line -->
	<line x1="142" y1="204" x2="258" y2="204" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round" />
</svg>

<style>
	@keyframes slowSpin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes pulseHalo {
		0%,
		100% {
			transform: scale(0.95);
			opacity: 0.22;
		}
		50% {
			transform: scale(1.07);
			opacity: 0.52;
		}
	}

	@keyframes gentleBob {
		0%,
		100% {
			transform: translateY(0px);
		}
		50% {
			transform: translateY(-4px);
		}
	}

	@keyframes dashFlow {
		to {
			stroke-dashoffset: -48;
		}
	}

	.spin-slow {
		transform-origin: 200px 135px;
		animation: slowSpin 38s linear infinite;
	}

	.halo-pulse {
		transform-origin: 200px 135px;
		animation: pulseHalo 4.8s ease-in-out infinite;
	}

	.human-bob-1 {
		animation: gentleBob 4s ease-in-out infinite;
	}

	.human-bob-2 {
		animation: gentleBob 4.4s ease-in-out 0.6s infinite;
	}

	.human-bob-3 {
		animation: gentleBob 3.8s ease-in-out 1.1s infinite;
	}

	.mesh-flow {
		stroke-dasharray: 6 10;
		animation: dashFlow 2.6s linear infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.spin-slow,
		.halo-pulse,
		.human-bob-1,
		.human-bob-2,
		.human-bob-3,
		.mesh-flow {
			animation: none;
		}
	}
</style>
