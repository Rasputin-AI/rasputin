<script lang="ts">
	import { LineChart, Tooltip } from 'layerchart';
	import type { FunctionDetail } from '~core/data-types';
	import { Tooltip as DeploymentTooltip } from '~ui/lib/components';
	import { buildFunctionHistory } from '../lib/build-function-history';
	import {
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredCallsTooltip,
	} from '../lib/format-function-metrics';
	import {
		formatFunctionDeploymentTime,
		formatFunctionHistoryWindow,
	} from '../lib/format-function-window';

	type MetricKey = 'calls' | 'p50' | 'p95' | 'failure_rate';

	interface Props {
		detail: FunctionDetail;
		kind: 'calls' | 'duration' | 'failures';
	}

	let { detail, kind }: Props = $props();

	let hoveredDeployment = $state<string | null>(null);

	const data = $derived(buildFunctionHistory(detail));
	const hasValues = $derived(data.some((point) => series.some((item) => point[item.key] !== null)));

	const title = $derived(
		{ calls: 'Calls / minute', duration: 'Duration', failures: 'Failure rate' }[kind],
	);

	const series = $derived<Array<{ key: MetricKey; label: string; color: string }>>(
		kind === 'duration'
			? [
					{ key: 'p50', label: 'p50', color: 'var(--color-foreground-lighter)' },
					{ key: 'p95', label: 'p95', color: 'var(--color-brand-link)' },
				]
			: [
					{
						key: kind === 'calls' ? 'calls' : 'failure_rate',
						label: title,
						color: kind === 'calls' ? 'var(--color-foreground-light)' : 'var(--color-brand-link)',
					},
				],
	);

	const axisClasses = {
		tickLabel: 'fill-foreground-lighter text-[10px]',
		rule: 'stroke-border-default',
		tick: 'stroke-border-default',
	};

	const valueFormat = new Intl.NumberFormat(undefined, {
		notation: 'compact',
		maximumFractionDigits: 1,
	});

	const formatTime = (date: Date) => {
		if (detail.bucket_minutes === 1440) {
			return new Date(date).toLocaleDateString(undefined, {
				month: 'short',
				day: 'numeric',
				timeZone: 'UTC',
			});
		}

		return detail.bucket_minutes >= 60
			? new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
			: new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
	};

	const formatValue = (value: number) => {
		if (kind === 'duration') return formatFunctionDuration(value);
		if (kind === 'failures') return `${value}%`;

		return valueFormat.format(value);
	};
</script>

<section class="space-y-3" aria-label={title}>
	<div class="flex items-center justify-between">
		<h3 class="text-sm font-medium">{title}</h3>
		{#if kind === 'duration'}
			<div class="flex gap-3 text-xs text-foreground-lighter"><span>p50 ≈</span><span class="text-brand-link">p95 ≈</span></div>
		{/if}
	</div>
	<div class="relative">
		<LineChart
			{data}
			x="date"
			{series}
			xDomain={[new Date(detail.from), new Date(detail.to)]}
			xNice={false}
			yDomain={[0, null]}
			height={164}
			padding={{ top: 8, bottom: 24, left: 40, right: 8 }}
			rule={false}
			points={false}
			tooltipContext={{ mode: 'bisect-x' }}
			highlight={{
				axis: 'x',
				lines: { stroke: 'var(--color-foreground-muted)', strokeWidth: 1 },
				points: { r: 3.5, stroke: 'var(--color-background-default)', strokeWidth: 2 },
				motion: 'none',
			}}
			props={{
				xAxis: { ticks: 4, format: formatTime, classes: axisClasses },
				yAxis: { ticks: 3, format: formatValue, classes: axisClasses },
				grid: { class: 'stroke-border-default opacity-50' },
				spline: { strokeWidth: 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
			}}
		>
			{#snippet aboveContext({ context })}
				{#if context.width > 0}
					{#each detail.deployments as deployment (deployment.id)}
						{@const label = `Release ${deployment.release.slice(0, 7)} detected · ${formatFunctionDeploymentTime(deployment.first_seen_at)}`}
						<div
							class="pointer-events-none absolute z-10"
							style:left="{context.padding.left + context.xScale(new Date(deployment.first_seen_at)) - 4}px"
							style:top="{context.padding.top}px"
							style:height="{context.height}px"
						>
							<DeploymentTooltip content={label} classes={{ container: 'pointer-events-auto h-full' }}>
								<button
									type="button"
									class="group flex h-full w-2 cursor-help justify-center focus-visible:outline-2 focus-visible:outline-blue-500"
									aria-label={label}
									onmouseenter={() => hoveredDeployment = deployment.id}
									onmouseleave={() => hoveredDeployment = null}
									onfocus={() => hoveredDeployment = deployment.id}
									onblur={() => hoveredDeployment = null}
								>
									<span class="h-full w-px bg-blue-500 group-hover:w-0.5 group-focus-visible:w-0.5"></span>
								</button>
							</DeploymentTooltip>
						</div>
					{/each}
				{/if}
			{/snippet}
			
			{#snippet tooltip({ context })}
				{#if !hoveredDeployment}
				<Tooltip.Root {context} contained="window" variant="none" classes={{ root: 'z-[210]' }} motion="none" class="rounded-lg border border-border-default bg-background-default px-3 py-2.5 text-xs text-foreground-default shadow-lg">
					{#snippet children({ data: point })}
						<p class="mb-2 text-foreground-lighter">{formatFunctionHistoryWindow(point.bucket.from, point.bucket.to)}</p>
						<dl class="grid grid-cols-[1fr_auto] gap-x-5 gap-y-1 tabular-nums">
							{#if kind === 'calls'}
								<dt>Calls / minute</dt><dd>{point.calls === null ? '—' : valueFormat.format(point.calls)}</dd>
								<dt>Total calls</dt><dd>{formatFunctionCount(point.bucket.started_calls)}</dd>
							{:else if kind === 'duration'}
								{@const durationHint = formatMeasuredCallsTooltip(point.bucket.duration_sample_count)}
								<dt>Average</dt><dd>{formatFunctionDuration(point.bucket.average_duration_ms)}</dd>
								<dt>p50 ≈</dt><dd>{formatFunctionDuration(point.bucket.p50_duration_ms, point.bucket.p50_overflow)}</dd>
								<dt>p95 ≈</dt><dd>{formatFunctionDuration(point.bucket.p95_duration_ms, point.bucket.p95_overflow)}</dd>
								{#if durationHint}
									<dt class="col-span-2 text-foreground-lighter">{durationHint}</dt>
								{/if}
							{:else}
								<dt>Failure rate</dt><dd>{formatFunctionFailureRate(point.bucket.failure_rate)}</dd>
								<dt>Failed calls</dt><dd>{formatFunctionCount(point.bucket.failed_calls)}</dd>
								<dt>Completed calls</dt><dd>{formatFunctionCount(point.bucket.completed_calls)}</dd>
							{/if}
						</dl>
					{/snippet}
				</Tooltip.Root>
				{/if}
			{/snippet}
		</LineChart>

		{#if !hasValues}
			<p class="pointer-events-none absolute inset-0 flex items-center justify-center pb-6 text-xs text-foreground-lighter">{kind === 'duration' ? 'No chartable timings' : 'No chartable data'}</p>
		{/if}
	</div>
</section>
