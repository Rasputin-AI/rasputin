<script lang="ts">
	import { CELL_PULSE_MS, pulseCells } from '../lib/landing-page-hero-reveal';
	import type { HeroFrame } from '../lib/landing-page-hero-stage-layout';

	interface Props {
		frame: HeroFrame;
	}

	let { frame }: Props = $props();

	const cells = $derived(pulseCells(frame));
</script>

<div class="pulse" style:--pulse-ms="{CELL_PULSE_MS}ms" aria-hidden="true">
	{#each cells as cell (`${cell.x},${cell.y}`)}
		<div
			class="cell"
			style:left="calc(50% + {cell.x}px)"
			style:top="{cell.y}px"
			style:--delay="{cell.delay}ms"
		></div>
	{/each}
</div>

<style>
	.pulse {
		position: absolute;
		inset: 0;
		z-index: -10;
		pointer-events: none;
		overflow: hidden;
	}

	.cell {
		position: absolute;
		width: 64px;
		height: 64px;
		box-sizing: border-box;
		background: rgb(153 41 63 / 0.08);
		box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-border-brand) 72%, transparent);
		opacity: 0;
		animation: lit var(--pulse-ms) ease-out var(--delay) both;
	}

	@keyframes lit {
		0% {
			opacity: 0;
		}
		16% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.pulse {
			display: none;
		}
	}
</style>
