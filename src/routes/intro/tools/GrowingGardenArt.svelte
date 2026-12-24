<script lang="ts">
	interface Props {
		active?: boolean;
	}

	let { active = false }: Props = $props();
</script>

<svg
	viewBox="0 0 400 280"
	class="h-auto max-h-[19dvh] w-full overflow-visible sm:max-h-[23dvh]"
	class:is-active={active}
	role="img"
	aria-label="Illustration of seeds dropping into soil and growing into a blooming garden"
>
	<defs>
		<linearGradient id="soilGrad" x1="0%" y1="0%" x2="0%" y2="100%">
			<stop offset="0%" style="stop-color: var(--illus-earth); stop-opacity: 0.42;" />
			<stop offset="100%" style="stop-color: var(--background); stop-opacity: 0;" />
		</linearGradient>
	</defs>

	<path d="M40 220 Q200 192 360 220 L360 260 L40 260 Z" fill="url(#soilGrad)" />
	<path
		d="M40 220 Q200 192 360 220"
		fill="none"
		stroke="var(--accent)"
		stroke-opacity="0.7"
		stroke-width="2"
		stroke-linecap="round"
	/>

	<ellipse cx="128" cy="212" rx="4" ry="6" fill="var(--accent)" opacity="0" class="seed-drop-1" />
	<ellipse cx="200" cy="205" rx="5" ry="7" fill="var(--foreground)" opacity="0" class="seed-drop-2" />
	<ellipse cx="272" cy="212" rx="4" ry="6" fill="var(--accent)" opacity="0" class="seed-drop-3" />

	<path
		d="M128 212 Q125 170 112 145"
		fill="none"
		stroke="var(--primary)"
		stroke-width="2.5"
		stroke-linecap="round"
		class="draw-stem"
	/>
	<path d="M120 165 C102 158, 98 142, 114 146" fill="var(--illus-green)" class="grow-leaf leaf-d1" />
	<path d="M123 175 C140 166, 144 152, 128 158" fill="var(--illus-green-soft)" class="grow-leaf leaf-d2" />

	<path
		d="M200 205 Q196 140 200 84"
		fill="none"
		stroke="var(--primary)"
		stroke-width="3.2"
		stroke-linecap="round"
		class="draw-stem"
	/>
	<path d="M198 160 C170 152, 164 128, 195 138" fill="var(--illus-green)" class="grow-leaf leaf-d1" />
	<path d="M200 144 C228 136, 234 112, 202 122" fill="var(--illus-green)" class="grow-leaf leaf-d2" />
	<path d="M198 118 C176 110, 174 92, 197 100" fill="var(--illus-green-soft)" class="grow-leaf leaf-d3" />

	<path
		d="M272 212 Q276 172 288 148"
		fill="none"
		stroke="var(--primary)"
		stroke-width="2.5"
		stroke-linecap="round"
		class="draw-stem"
	/>
	<path d="M280 168 C298 160, 302 145, 286 150" fill="var(--illus-green)" class="grow-leaf leaf-d2" />
	<path d="M276 180 C260 172, 256 158, 272 164" fill="var(--illus-green-soft)" class="grow-leaf leaf-d3" />

	<g transform="translate(200, 76)" class="bloom-flower">
		<circle r="24" fill="var(--illus-blue)" fill-opacity="0.22" />
		<ellipse cx="0" cy="-12" rx="6" ry="11" fill="var(--illus-petal)" stroke="var(--accent)" stroke-width="1" />
		<ellipse cx="11.5" cy="-4" rx="6" ry="11" transform="rotate(72 11.5 -4)" fill="var(--illus-petal)" stroke="var(--accent)" stroke-width="1" />
		<ellipse cx="7" cy="9.5" rx="6" ry="11" transform="rotate(144 7 9.5)" fill="var(--illus-petal)" stroke="var(--accent)" stroke-width="1" />
		<ellipse cx="-7" cy="9.5" rx="6" ry="11" transform="rotate(216 -7 9.5)" fill="var(--illus-petal)" stroke="var(--accent)" stroke-width="1" />
		<ellipse cx="-11.5" cy="-4" rx="6" ry="11" transform="rotate(288 -11.5 -4)" fill="var(--illus-petal)" stroke="var(--accent)" stroke-width="1" />
		<circle r="6" fill="var(--accent)" />
		<circle r="2.2" fill="var(--foreground)" />
	</g>

	<circle cx="155" cy="86" r="2" fill="var(--illus-earth)" class="mote-1" />
	<circle cx="248" cy="94" r="2.2" fill="var(--illus-blue)" class="mote-2" />
	<circle cx="200" cy="36" r="2" fill="var(--illus-green)" class="mote-3" />
</svg>

<style>
	.draw-stem {
		stroke-dasharray: 220;
		stroke-dashoffset: 220;
		transition: stroke-dashoffset 1.6s cubic-bezier(0.22, 1, 0.36, 1) 0.25s;
	}

	svg.is-active .draw-stem {
		stroke-dashoffset: 0;
	}

	.grow-leaf {
		transform-box: fill-box;
		transform-origin: bottom center;
		transform: scale(0);
		opacity: 0;
		transition:
			transform 1s cubic-bezier(0.34, 1.56, 0.64, 1),
			opacity 0.7s ease;
	}

	svg.is-active .grow-leaf {
		transform: scale(1);
		opacity: 1;
	}

	svg.is-active .leaf-d1 {
		transition-delay: 0.85s;
	}

	svg.is-active .leaf-d2 {
		transition-delay: 1.05s;
	}

	svg.is-active .leaf-d3 {
		transition-delay: 1.25s;
	}

	@keyframes seedDrop {
		0% {
			transform: translateY(-28px);
			opacity: 0;
		}
		35% {
			opacity: 1;
		}
		80% {
			transform: translateY(0px);
			opacity: 1;
		}
		100% {
			transform: translateY(3px);
			opacity: 0.85;
		}
	}

	svg.is-active .seed-drop-1 {
		animation: seedDrop 1.2s ease-out 0.1s forwards;
	}

	svg.is-active .seed-drop-2 {
		animation: seedDrop 1.2s ease-out 0.35s forwards;
	}

	svg.is-active .seed-drop-3 {
		animation: seedDrop 1.2s ease-out 0.55s forwards;
	}

	.bloom-flower {
		transform-box: fill-box;
		transform-origin: center;
		transform: scale(0) rotate(-35deg);
		opacity: 0;
		transition:
			transform 1.2s cubic-bezier(0.34, 1.56, 0.64, 1) 1.5s,
			opacity 0.8s ease 1.5s;
	}

	svg.is-active .bloom-flower {
		transform: scale(1) rotate(0deg);
		opacity: 1;
	}

	.mote-1 {
		animation: introFloatMote 5s ease-in-out infinite;
	}

	.mote-2 {
		animation: introFloatMote 6.2s ease-in-out 1s infinite;
	}

	.mote-3 {
		animation: introFloatMote 4.6s ease-in-out 2s infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.draw-stem,
		.grow-leaf,
		.bloom-flower {
			transition: none;
		}
		.mote-1,
		.mote-2,
		.mote-3,
		svg.is-active .seed-drop-1,
		svg.is-active .seed-drop-2,
		svg.is-active .seed-drop-3 {
			animation: none;
		}
		svg.is-active .seed-drop-1,
		svg.is-active .seed-drop-2,
		svg.is-active .seed-drop-3 {
			opacity: 0.85;
		}
	}
</style>
