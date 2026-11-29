<script lang="ts">
	import type { Point } from '../lib/landing-page-hero-polyline';
	import {
		describeCalls,
		isFailedFunction,
		type SampleFunction,
		type SampleRun,
	} from '../lib/landing-page-hero-sample-runs';

	interface Props {
		fn: SampleFunction;
		index: number;
		run: SampleRun;
		at: Point;
		shift: string;
		delay: string;
		selected: boolean;
		linked: boolean;
		invite?: boolean;
		onselect: () => void;
		oninspect: () => void;
		onrelease: () => void;
	}

	let {
		fn,
		index,
		run,
		at,
		shift,
		delay,
		selected,
		linked,
		invite = false,
		onselect,
		oninspect,
		onrelease,
	}: Props = $props();
</script>

<button
	type="button"
	data-function={index}
	data-linked={linked || undefined}
	data-failed={isFailedFunction(run, index) || undefined}
	data-idle={fn.calls === 0 || undefined}
	data-invite={invite || undefined}
	class="node group absolute grid size-8 cursor-pointer place-items-center outline-none"
	style:--x="{at.x}px"
	style:--y="{at.y}px"
	style:--shift={shift}
	style:--reveal-delay={delay}
	aria-pressed={selected}
	aria-label="{fn.name}, {describeCalls(fn).count}"
	onclick={onselect}
	onpointerenter={oninspect}
	onpointerleave={onrelease}
	onfocus={oninspect}
	onblur={onrelease}
>
	<span
		class="chip relative grid size-3.5 place-items-center rounded-[3px] border border-border-stronger bg-background-default transition duration-150 group-hover:scale-115 group-hover:border-foreground-lighter group-focus-visible:scale-115 group-data-linked:scale-115 group-data-linked:border-foreground-lighter group-data-failed:border-border-brand group-data-idle:border-dashed group-data-idle:border-foreground-muted group-aria-pressed:border-border-brand"
	>
		<span
			class="size-1 rounded-[1px] bg-foreground-lighter group-data-failed:bg-border-brand group-data-idle:opacity-0 group-aria-pressed:bg-border-brand"
		></span>
	</span>
	<span
		class="label pointer-events-none absolute bottom-[calc(100%-4px)] left-1/2 rounded bg-background-default px-1.5 py-px font-mono text-[11px] leading-4 whitespace-nowrap text-foreground-light opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:text-foreground-default group-aria-pressed:opacity-100"
	>
		{fn.name}
	</span>
</button>

<style>
	.node {
		left: calc(50% + var(--x) - 16px);
		top: calc(var(--y) - 16px);
		opacity: 0;
		pointer-events: none;
	}
	:global(.is-ready) .node {
		opacity: 1;
		pointer-events: auto;
	}
	:global(.is-wave) .node {
		opacity: 0;
		pointer-events: auto;
		animation: node-in 220ms ease-out var(--reveal-delay) both;
	}
	@keyframes node-in {
		from {
			opacity: 0;
			transform: scale(0.78);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}
	:global(.is-gliding) .node {
		transition:
			left 620ms cubic-bezier(0.2, 0.8, 0.2, 1),
			top 620ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.label {
		transform: translateX(var(--shift));
	}
	.node[aria-pressed='true'] .chip {
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-border-brand) 22%, transparent);
	}
	.node:focus-visible .chip {
		box-shadow:
			0 0 0 3px var(--color-background-default),
			0 0 0 4px var(--color-border-brand);
	}
	.node[data-failed] .chip::after {
		content: '';
		position: absolute;
		inset: -5px;
		border: 1px solid var(--color-border-brand);
		border-radius: 6px;
		animation: error-pulse 2.4s ease-out infinite;
	}
	@keyframes error-pulse {
		0% {
			opacity: 0.7;
			transform: scale(0.75);
		}
		70%,
		100% {
			opacity: 0;
			transform: scale(1.6);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.is-gliding) .node,
		.chip {
			transition: none;
		}
		.node[data-failed] .chip::after {
			animation: none;
			opacity: 0.45;
			transform: scale(1.15);
		}
	}
</style>