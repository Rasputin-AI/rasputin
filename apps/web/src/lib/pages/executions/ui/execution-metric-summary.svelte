<script lang="ts">
	import type { ExecutionMetricSummary } from '~core/data-types';
	import { Tooltip } from '~ui/lib/components';
	import {
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredExecutionsTooltip,
	} from '../../functions/lib/format-function-metrics';

	interface Props {
		summary: ExecutionMetricSummary;
	}

	let { summary }: Props = $props();

	const durationHint = $derived(formatMeasuredExecutionsTooltip(summary.duration_sample_count));

	const cards = $derived([
		{
			label: 'Calls',
			value: formatFunctionCount(summary.started_executions),
			hint: undefined,
		},
		{
			label: 'Average',
			value: formatFunctionDuration(summary.average_duration_ms),
			hint: durationHint,
		},
		{
			label: 'p95',
			value: formatFunctionDuration(summary.p95_duration_ms, summary.p95_overflow),
			hint: durationHint,
		},
		{
			label: 'Failure rate',
			value: formatFunctionFailureRate(summary.failure_rate),
			hint: undefined,
		},
	]);
</script>

<dl class="grid grid-cols-4 gap-2">
	{#each cards as card (card.label)}
		<div
			class="min-w-0 rounded-md border border-border-default bg-background-surface-100 px-3 py-2.5"
		>
			<dt class="text-xs text-foreground-lighter">
				{#if card.hint}
					<span class="inline-flex items-center gap-1">
						{card.label}
						<Tooltip content={card.hint} />
					</span>
				{:else}
					{card.label}
				{/if}
			</dt>
			<dd class="mt-1 text-2xl font-medium tracking-tight tabular-nums">{card.value}</dd>
		</div>
	{/each}
</dl>
