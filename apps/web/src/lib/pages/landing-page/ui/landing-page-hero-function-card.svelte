<script lang="ts">
	import type { Point } from '../lib/landing-page-hero-polyline';
	import { describeCalls, type SampleRun } from '../lib/landing-page-hero-sample-runs';
	import { CARD_WIDTH } from '../lib/landing-page-hero-stage-layout';

	interface Props {
		run: SampleRun;
		index: number;
		at: Point;
		delay?: string;
	}

	let { run, index, at, delay = '0ms' }: Props = $props();

	const fn = $derived(run.functions[index]);
	const calls = $derived(describeCalls(fn));
</script>

<div
	class="card"
	data-hero-card
	style:--card-x="{at.x}px"
	style:--card-y="{at.y}px"
	style:--card-w="{CARD_WIDTH}px"
	style:--reveal-delay={delay}
	aria-live="polite"
>
	<p class="text-[11px] text-foreground-lighter">{run.label}</p>
	<p class="mt-1 truncate font-mono text-sm text-foreground-default">{fn.name}</p>
	<p class="mt-2 text-xs leading-5 text-foreground-light">
		<span class="whitespace-nowrap">{calls.count}</span>
		{#if calls.average}
			<span class="text-foreground-muted">·</span>
			<span class="whitespace-nowrap">{calls.average}</span>
		{/if}
	</p>
	{#if fn.note}
		<div class="mt-3 border-t border-border-muted pt-2.5 text-xs leading-5">
			<p
				class={fn.note.kind === 'exception'
					? 'font-medium text-brand-link'
					: 'text-foreground-lighter'}
			>
				{fn.note.kind === 'exception' ? 'Exception' : 'Observation'}
			</p>
			<p class="text-foreground-light">{fn.note.text}</p>
		</div>
	{/if}
</div>

<style>
	.card {
		position: absolute;
		left: calc(50% + var(--card-x));
		top: var(--card-y);
		width: var(--card-w);
		padding: 12px 14px 13px;
		border: 1px solid var(--color-border-default);
		border-radius: 8px;
		background: var(--color-background-default);
		box-shadow: 0 8px 24px -12px rgb(0 0 0 / 0.18);
		text-align: left;
		transition:
			left 620ms cubic-bezier(0.2, 0.8, 0.2, 1),
			top 620ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	:global(.is-wave) .card {
		opacity: 0;
		animation: card-in 220ms ease-out var(--reveal-delay) both;
	}

	:global(.card-slot:not(.is-open)) .card {
		transition: none;
	}

	@keyframes card-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@media (width < 80rem) {
		.card {
			position: relative;
			left: auto;
			top: auto;
			width: auto;
			max-width: 22rem;
			margin: 0 auto;
			transition: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card {
			transition: none;
			animation: none;
		}
	}
</style>
