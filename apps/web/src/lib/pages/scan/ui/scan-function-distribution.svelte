<script lang="ts">
	import { BarChart, Bars, Labels, Tooltip as LayerChartTooltip } from 'layerchart';
	import { type AppFunctions, formatCount } from '../lib/describe-scan';

	interface Props {
		apps: AppFunctions[];
	}

	let { apps }: Props = $props();

	const ROW_HEIGHT = 36;
	/** Width of one character of the 12px monospace app names. */
	const LABEL_CHARACTER_WIDTH = 7.3;

	const longestPath = $derived(Math.max(...apps.map((app) => app.path.length)));
	const labelWidth = $derived(Math.min(200, Math.ceil(longestPath * LABEL_CHARACTER_WIDTH) + 16));
</script>

<figure class="max-w-2xl">
	<figcaption class="mb-3 text-sm text-foreground-light">
		Functions Rasputin can record, by app
	</figcaption>

	<BarChart
		data={apps}
		x="instrumentable"
		y="path"
		orientation="horizontal"
		axis="y"
		grid={false}
		rule={false}
		bandPadding={0.55}
		height={apps.length * ROW_HEIGHT}
		padding={{ left: labelWidth, right: 48 }}
		cRange={['var(--color-pill-success-fg)']}
		props={{
			yAxis: {
				tickMarks: false,
				tickLength: 0,
				// Names start at the left edge, in line with the rest of the page.
				tickLabelProps: { textAnchor: 'start', dx: -labelWidth },
				classes: { tickLabel: 'fill-foreground-light stroke-none font-mono text-xs' },
			},
		}}
	>
		{#snippet marks()}
			<Bars radius={4} rounded="right" strokeWidth={0} />
			<Labels
				format={(value: number) => formatCount(value)}
				offset={8}
				class="fill-foreground-default stroke-none text-xs tabular-nums"
			/>
		{/snippet}

		{#snippet tooltip({ context })}
			<LayerChartTooltip.Root
				{context}
				contained="window"
				variant="none"
				class="rounded-md border border-border-default bg-background-default px-3 py-2 text-xs text-foreground-default shadow-lg"
			>
				{#snippet children({ data })}
					{formatCount(data.instrumentable)} of {formatCount(data.total)} functions
				{/snippet}
			</LayerChartTooltip.Root>
		{/snippet}
	</BarChart>
</figure>
