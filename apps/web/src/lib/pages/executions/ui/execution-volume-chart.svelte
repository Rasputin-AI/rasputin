<script lang="ts">
	import { BarChart, Tooltip as LayerChartTooltip } from 'layerchart';
	import type { ExecutionTypeMetrics, FunctionListRange } from '~core/data-types';
	import { buildExecutionVolumeChart } from '../lib/build-execution-volume-chart';
	import { formatExecutionVolumeHeading } from '../lib/format-execution-volume-heading';

	interface Props {
		metrics: ExecutionTypeMetrics;
		range: FunctionListRange;
	}

	let { metrics, range }: Props = $props();

	const chart = $derived(buildExecutionVolumeChart(metrics));
	const heading = $derived(formatExecutionVolumeHeading(metrics.summary.started_executions, range));

	const barFill = {
		ghost: 'color-mix(in srgb, var(--color-foreground-light) 18%, transparent)',
		volume: 'color-mix(in srgb, var(--color-foreground-light) 70%, transparent)',
	} as const;
</script>

<section class="space-y-2" aria-label={heading}>
	<h3 class="text-sm font-medium">{heading}</h3>
	<BarChart
		data={chart.values}
		x="date"
		y="barHeight"
		c="shade"
		cDomain={['ghost', 'volume']}
		cRange={[barFill.ghost, barFill.volume]}
		axis={false}
		grid={false}
		rule={false}
		bandPadding={0.1}
		padding={0}
		yDomain={[0, null]}
		height={72}
		props={{ bars: { radius: 1, strokeWidth: 0 } }}
	>
		{#snippet tooltip({ context })}
			<LayerChartTooltip.Root {context} class="text-xs" contained="window">
				{#snippet children({ data })}
					{data.tooltip}
				{/snippet}
			</LayerChartTooltip.Root>
		{/snippet}
	</BarChart>
	<div class="grid grid-cols-3 text-xs tabular-nums text-foreground-lighter">
		<span>{chart.startLabel}</span>
		<span class="text-center">{chart.middleLabel}</span>
		<span class="text-right">{chart.endLabel}</span>
	</div>
</section>
