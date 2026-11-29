<script lang="ts">
	import { BarChart, Tooltip as LayerChartTooltip } from 'layerchart';
	import { Tooltip } from '~ui/lib/components';
	import { buildErrorGroupBarChart } from '../lib/build-error-group-bar-chart';

	interface Props {
		dailyCounts: Record<string, number>;
	}

	let { dailyCounts }: Props = $props();

	const chart = $derived(buildErrorGroupBarChart(dailyCounts));

	const barFill = {
		ghost: 'color-mix(in srgb, var(--color-foreground-light) 18%, transparent)',
		error: 'color-mix(in srgb, var(--color-foreground-light) 70%, transparent)',
	} as const;
</script>

<section class="space-y-2" aria-label="Occurrences over the last 30 days">
<div class="flex items-center gap-1">
	<p class="text-[11px] font-medium tracking-wide text-foreground-lighter uppercase">
		Last 30 days
	</p>
	<Tooltip content="How many times this specific error was thrown in the last 30 days" classes={{ helpIcon: 'size-3!' }} />

</div>
	<BarChart
		data={chart.values}
		x="date"
		y="barHeight"
		c="shade"
		cDomain={['ghost', 'error']}
		cRange={[barFill.ghost, barFill.error]}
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
