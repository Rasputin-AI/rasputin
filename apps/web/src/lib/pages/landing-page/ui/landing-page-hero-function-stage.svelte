<script lang="ts">
	import type { Point } from '../lib/landing-page-hero-polyline';
	import type { SampleRun } from '../lib/landing-page-hero-sample-runs';
	import { labelShift, type Rect } from '../lib/landing-page-hero-stage-layout';
	import LandingPageHeroCallHighlight from './landing-page-hero-call-highlight.svelte';
	import LandingPageHeroFunctionNode from './landing-page-hero-function-node.svelte';

	interface Props {
		run: SampleRun;
		nodes: Point[];
		delays: number[];
		selected: number;
		cardOpen: boolean;
		cardAt: Point;
		linked: Set<number>;
		flash: { node: number; key: number } | undefined;
		quiet?: Rect;
		shown: boolean;
		waving: boolean;
		gliding: boolean;
		invite: boolean;
		onselect: (index: number) => void;
		oninspect: (index: number) => void;
		onrelease: (index: number) => void;
		stage?: HTMLElement;
	}

	let {
		run,
		nodes,
		delays,
		selected,
		cardOpen,
		cardAt,
		linked,
		flash,
		quiet,
		shown,
		waving,
		gliding,
		invite,
		onselect,
		oninspect,
		onrelease,
		stage = $bindable(),
	}: Props = $props();
</script>

<div
	bind:this={stage}
	class="stage"
	class:is-ready={shown}
	class:is-wave={waving}
	class:is-gliding={gliding}
	role="group"
	aria-label="Functions in {run.label}"
>
	<LandingPageHeroCallHighlight {run} {flash} {nodes} {quiet} />
	{#each run.functions as fn, index (index)}
		<LandingPageHeroFunctionNode
			{fn}
			{index}
			{run}
			at={nodes[index]}
			shift={labelShift(nodes[index], cardOpen && index === selected ? cardAt : undefined)}
			delay="{delays[index]}ms"
			selected={cardOpen && index === selected}
			linked={linked.has(index)}
			invite={invite && index === run.defaultFunction}
			onselect={() => onselect(index)}
			oninspect={() => oninspect(index)}
			onrelease={() => onrelease(index)}
		/>
	{/each}
</div>

<style>
	.stage {
		position: absolute;
		inset-inline: 0;
		top: var(--copy-top);
		height: 0;
	}

	@media (width < 80rem) {
		.stage {
			position: relative;
			top: auto;
			height: 192px;
		}
	}

	@media (width < 40rem) {
		.stage {
			display: none;
		}
	}

	.stage :global([data-invite] .chip) {
		animation: invite 1.5s ease-out 1;
	}

	@keyframes invite {
		0%,
		100% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-border-brand) 0%, transparent);
		}
		40% {
			box-shadow: 0 0 0 7px color-mix(in srgb, var(--color-border-brand) 26%, transparent);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.stage :global([data-invite] .chip) {
			animation: none;
		}
	}
</style>
