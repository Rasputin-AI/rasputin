<script lang="ts">
	import type { Point } from '../lib/landing-page-hero-polyline';
	import type { SampleRun } from '../lib/landing-page-hero-sample-runs';
	import LandingPageHeroFunctionCard from './landing-page-hero-function-card.svelte';

	interface Props {
		shown: boolean;
		cardOpen: boolean;
		waving: boolean;
		run: SampleRun;
		selected: number;
		cardAt: Point;
		delay: string;
	}

	let { shown, cardOpen, waving, run, selected, cardAt, delay }: Props = $props();
</script>

{#if shown}
	<div
		class="card-slot"
		class:is-open={cardOpen}
		class:is-wave={waving}
		aria-hidden={!cardOpen}
	>
		<LandingPageHeroFunctionCard {run} index={selected} at={cardAt} {delay} />
	</div>
{/if}

<style>
	.card-slot {
		position: absolute;
		inset-inline: 0;
		top: var(--copy-top);
		height: 0;
	}
	.card-slot:not(.is-open) {
		visibility: hidden;
		pointer-events: none;
	}
	@media (width < 80rem) {
		.card-slot {
			position: relative;
			top: auto;
			height: auto;
			padding-top: 16px;
		}
		.card-slot:not(.is-open) {
			display: none;
		}
	}

	@media (width < 40rem) {
		.card-slot {
			display: none;
		}
	}
</style>