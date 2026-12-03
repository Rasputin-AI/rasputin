<script lang="ts">
	import { BarChart, Tooltip as LayerChartTooltip } from 'layerchart';
	import type { ExecutionTypeMetrics } from '~core/data-types';
	import { Tabs } from '~ui/lib/components';
	import {
		buildFunctionHistoryDeployments,
		FUNCTION_HISTORY_KINDS,
		type FunctionHistoryKind,
		functionHistoryKindLabel,
		functionHistoryKindTitle,
	} from '../../functions/lib/build-function-history';
	import { formatFunctionHistoryAxisValue } from '../../functions/lib/format-function-history-tooltip';
	import {
		formatFunctionHistoryAxisTimeTick,
		formatFunctionHistoryWindow,
	} from '../../functions/lib/format-function-window';
	import { buildExecutionHistoryChart } from '../lib/build-execution-history';
	import { executionHistoryTooltipRows } from '../lib/format-execution-history-tooltip';

	interface Props {
		metrics: ExecutionTypeMetrics;
		kind: FunctionHistoryKind;
		onKindChange: (kind: FunctionHistoryKind) => void;
	}

	let { metrics, kind, onKindChange }: Props = $props();

	const chart = $derived(buildExecutionHistoryChart(metrics, kind));
	const deployments = $derived(buildFunctionHistoryDeployments(metrics));
	const title = $derived(functionHistoryKindTitle[kind]);

	const tabs = FUNCTION_HISTORY_KINDS.map((value) => ({
		value,
		label: functionHistoryKindLabel[value],
	}));

	const chartPadding = { top: 8, bottom: 24, left: 40, right: 12 };
	const plotInset = chartPadding.left + chartPadding.right;

	const barFill: Record<'missing' | 'zero' | 'value', string> = {
		missing: 'transparent',
		zero: 'color-mix(in srgb, var(--color-brand-link) 28%, transparent)',
		value: 'var(--color-brand-link)',
	};

	const axisClasses = {
		tickLabel: 'fill-foreground-lighter text-[10px]',
		rule: 'hidden',
		tick: 'hidden',
	};
</script>

<section class="space-y-3" aria-label={title}>
	<Tabs value={kind} {tabs} onChange={onKindChange} ariaLabel="History metric" />
	<div class="relative">
		<BarChart
			data={chart.values}
			x="date"
			y="barHeight"
			c="shade"
			cDomain={['missing', 'zero', 'value']}
			cRange={[barFill.missing, barFill.zero, barFill.value]}
			yDomain={[0, chart.yMax]}
			height={180}
			bandPadding={0.12}
			rule={false}
			motion="none"
			padding={chartPadding}
			tooltipContext={{ mode: 'band' }}
			highlight={{
				area: { class: 'fill-foreground-default/10' },
				lines: { class: 'stroke-foreground-light', strokeWidth: 1 },
				axis: 'x',
				motion: 'none',
			}}
			props={{
				bars: { radius: 1, strokeWidth: 0 },
				grid: { class: 'stroke-border-default opacity-50' },
				xAxis: {
					ticks: 4,
					tickMarks: false,
					tickLength: 0,
					tickLabelProps: { dy: 10 },
					format: (date: Date) =>
						formatFunctionHistoryAxisTimeTick(date, metrics.bucket_minutes, chart.values[0]?.date),
					classes: axisClasses,
				},
				yAxis: {
					ticks: 3,
					tickMarks: false,
					tickLength: 0,
					format: (value: number) => formatFunctionHistoryAxisValue(value, kind),
					classes: axisClasses,
				},
			}}
		>
			{#snippet tooltip({ context })}
				<LayerChartTooltip.Root
					{context}
					x="data"
					y="pointer"
					xOffset={8}
					yOffset={8}
					contained="window"
					variant="none"
					motion="none"
					fadeDuration={0}
					classes={{ root: 'z-[210]' }}
					class="rounded-md border border-border-default bg-background-default px-3 py-2.5 text-xs text-foreground-default shadow-lg"
				>
					{#snippet children({ data: bar })}
						<p class="mb-2 text-foreground-lighter">
							{formatFunctionHistoryWindow(bar.bucket.from, bar.bucket.to)}
						</p>
						<dl class="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1 tabular-nums">
							{#each executionHistoryTooltipRows(bar, kind) as row, index (`${row.label}-${index}`)}
								{#if row.span}
									<dt class="col-span-2 text-foreground-lighter">{row.label}</dt>
								{:else}
									<dt>{row.label}</dt>
									<dd>{row.value}</dd>
								{/if}
							{/each}
						</dl>
					{/snippet}
				</LayerChartTooltip.Root>
			{/snippet}
		</BarChart>
		{#each deployments as marker (marker.id)}
			<div
				class="pointer-events-none absolute z-10 w-px bg-pill-info-fg"
				style:left={`calc(${chartPadding.left}px + (100% - ${plotInset}px) * ${marker.t})`}
				style:top={`${chartPadding.top}px`}
				style:bottom={`${chartPadding.bottom}px`}
			></div>
		{/each}
		{#if !chart.hasValues}
			<p
				class="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-foreground-lighter"
			>
				{kind === 'duration' ? 'No chartable timings' : 'No chartable data'}
			</p>
		{/if}
	</div>
</section>
