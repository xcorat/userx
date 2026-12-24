<svg
	viewBox="0 0 400 280"
	class="h-auto max-h-[36dvh] w-full overflow-visible"
	role="img"
	aria-label="Illustration of humans gathered around a glowing digital commons"
>
	<defs>
		<radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
			<stop offset="0%" style="stop-color: var(--illus-green); stop-opacity: 0.32;" />
			<stop offset="58%" style="stop-color: var(--illus-earth); stop-opacity: 0.16;" />
			<stop offset="100%" style="stop-color: var(--background); stop-opacity: 0;" />
		</radialGradient>
		<linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
			<stop offset="0%" style="stop-color: var(--illus-green);" />
			<stop offset="50%" style="stop-color: var(--illus-blue);" />
			<stop offset="100%" style="stop-color: var(--accent);" />
		</linearGradient>
	</defs>

	<circle cx="200" cy="140" r="112" fill="url(#sunGlow)" class="halo-pulse" />
	<circle
		cx="200"
		cy="140"
		r="88"
		fill="none"
		stroke="url(#ringGrad)"
		stroke-width="1.25"
		stroke-dasharray="4 6"
		stroke-opacity="0.65"
		class="spin-slow"
	/>
	<circle
		cx="200"
		cy="140"
		r="56"
		fill="none"
		stroke="var(--illus-blue)"
		stroke-width="1.2"
		stroke-opacity="0.55"
		class="halo-pulse-delayed"
	/>

	<path
		d="M115 170 Q200 115 285 170"
		fill="none"
		stroke="var(--primary)"
		stroke-opacity="0.45"
		stroke-width="1.6"
		stroke-dasharray="3 5"
	/>
	<path
		d="M140 98 Q200 140 260 98"
		fill="none"
		stroke="var(--accent)"
		stroke-opacity="0.45"
		stroke-width="1.6"
		stroke-dasharray="3 5"
	/>

	<!-- Center Commons Emblem (Araliya Blossom) -->
	<g transform="translate(200, 140)">
		<circle r="19" fill="var(--card)" stroke="var(--primary)" stroke-opacity="0.7" stroke-width="1.6" />
		<g class="spin-slow" style="transform-origin: 0px 0px;">
			<ellipse cx="0" cy="-9" rx="4" ry="7" fill="var(--illus-earth)" fill-opacity="0.92" />
			<ellipse
				cx="8.5"
				cy="-3"
				rx="4"
				ry="7"
				transform="rotate(72 8.5 -3)"
				fill="var(--illus-green)"
				fill-opacity="0.95"
			/>
			<ellipse
				cx="5.2"
				cy="7.5"
				rx="4"
				ry="7"
				transform="rotate(144 5.2 7.5)"
				fill="var(--primary)"
				fill-opacity="0.9"
			/>
			<ellipse
				cx="-5.2"
				cy="7.5"
				rx="4"
				ry="7"
				transform="rotate(216 -5.2 7.5)"
				fill="var(--illus-blue)"
				fill-opacity="0.9"
			/>
			<ellipse
				cx="-8.5"
				cy="-3"
				rx="4"
				ry="7"
				transform="rotate(288 -8.5 -3)"
				fill="var(--accent)"
				fill-opacity="0.9"
			/>
		</g>
		<circle r="4" fill="var(--foreground)" stroke="var(--card)" stroke-width="1.4" />
	</g>

	<g class="human-bob-1" transform="translate(105, 165)">
		<circle cx="0" cy="-16" r="10" fill="var(--card)" stroke="var(--primary)" stroke-width="2" />
		<path
			d="M-16 14 C-16 0, 16 0, 16 14"
			fill="var(--secondary)"
			stroke="var(--primary)"
			stroke-width="2"
			stroke-linecap="round"
		/>
	</g>

	<g class="human-bob-2" transform="translate(295, 165)">
		<circle cx="0" cy="-16" r="10" fill="var(--card)" stroke="var(--accent)" stroke-width="2" />
		<path
			d="M-16 14 C-16 0, 16 0, 16 14"
			fill="var(--secondary)"
			stroke="var(--accent)"
			stroke-width="2"
			stroke-linecap="round"
		/>
	</g>

	<g class="human-bob-3" transform="translate(142, 86)">
		<circle cx="0" cy="-12" r="7.5" fill="var(--card)" stroke="var(--info)" stroke-width="1.8" />
		<path
			d="M-12 10 C-12 0, 12 0, 12 10"
			fill="var(--secondary)"
			stroke="var(--info)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
	</g>

	<g class="human-bob-1" transform="translate(258, 86)">
		<circle cx="0" cy="-12" r="7.5" fill="var(--card)" stroke="var(--foreground)" stroke-width="1.8" />
		<path
			d="M-12 10 C-12 0, 12 0, 12 10"
			fill="var(--secondary)"
			stroke="var(--foreground)"
			stroke-width="1.8"
			stroke-linecap="round"
		/>
	</g>

	<circle cx="80" cy="95" r="2.5" fill="var(--illus-earth)" class="mote-1" />
	<circle cx="322" cy="105" r="2" fill="var(--illus-green)" class="mote-2" />
	<circle cx="205" cy="48" r="2.5" fill="var(--illus-blue)" class="mote-3" />
	<circle cx="165" cy="215" r="2" fill="var(--accent)" class="mote-2" />
	<circle cx="242" cy="212" r="2.5" fill="var(--primary)" class="mote-1" />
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

	@keyframes floatMote {
		0%,
		100% {
			transform: translateY(0px) translateX(0px);
			opacity: 0.35;
		}
		50% {
			transform: translateY(-12px) translateX(5px);
			opacity: 0.9;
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

	.spin-slow {
		transform-origin: 200px 140px;
		animation: slowSpin 38s linear infinite;
	}

	.halo-pulse {
		transform-origin: 200px 140px;
		animation: pulseHalo 4.8s ease-in-out infinite;
	}

	.halo-pulse-delayed {
		transform-origin: 200px 140px;
		animation: pulseHalo 4.8s ease-in-out 1.6s infinite;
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

	.mote-1 {
		animation: floatMote 5s ease-in-out infinite;
	}

	.mote-2 {
		animation: floatMote 6.2s ease-in-out 1s infinite;
	}

	.mote-3 {
		animation: floatMote 4.6s ease-in-out 2s infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.spin-slow,
		.halo-pulse,
		.halo-pulse-delayed,
		.human-bob-1,
		.human-bob-2,
		.human-bob-3,
		.mote-1,
		.mote-2,
		.mote-3 {
			animation: none;
		}
	}
</style>
