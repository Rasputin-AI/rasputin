<script lang="ts">
	import { describeCallPaths } from '../lib/landing-page-hero-call-route';
	import type { Point } from '../lib/landing-page-hero-polyline';
	import type { SampleRun } from '../lib/landing-page-hero-sample-runs';
	import type { Rect } from '../lib/landing-page-hero-stage-layout';

	interface Props {
		run: SampleRun;
		flash: { node: number; key: number } | undefined;
		nodes: Point[];
		quiet?: Rect;
	}

	let { run, flash, nodes, quiet }: Props = $props();
</script>

{#if flash}
	{#key flash.key}
		<svg
			class="pointer-events-none absolute top-0 left-1/2 overflow-visible"
			width="1"
			height="1"
			aria-hidden="true"
		>
			{#each describeCallPaths(run, flash.node, nodes, quiet) as path (path)}
				<path d={path} />
			{/each}
		</svg>
	{/key}
{/if}

<style>
	path {
		fill: none;
		stroke: var(--color-border-brand);
		stroke-width: 1.25;
		stroke-linecap: round;
		animation: call-flash 1.4s ease-out forwards;
	}

	@keyframes call-flash {
		0% {
			opacity: 0;
		}
		15% {
			opacity: 0.85;
		}
		100% {
			opacity: 0.12;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		path {
			animation: none;
			opacity: 0.6;
		}
	}
</style>
