<script lang="ts">
	import type { FunctionMetricSummary } from '~core/data-types';
	import { Tooltip } from '~ui/lib/components';
	import {
		CALLS_PER_EXECUTION_TOOLTIP,
		formatCallsPerExecution,
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredCallsTooltip,
	} from '../lib/format-function-metrics';

	interface Props {
		summary: FunctionMetricSummary;
		callsPerExecution?: number | null;
	}

	let { summary, callsPerExecution }: Props = $props();

	const durationHint = $derived(formatMeasuredCallsTooltip(summary.duration_sample_count));

	const cards = $derived([
		{
			label: 'Total calls',
			value: formatFunctionCount(summary.started_calls),
			hint: undefined,
		},
		...(callsPerExecution === undefined
			? []
			: [
					{
						label: 'Calls / execution',
						value: formatCallsPerExecution(callsPerExecution),
						hint: CALLS_PER_EXECUTION_TOOLTIP,
					},
				]),
		{
			label: 'Failed calls',
			value: formatFunctionCount(summary.failed_calls),
			hint: undefined,
		},
		{
			label: 'Failure rate',
			value: formatFunctionFailureRate(summary.failure_rate),
			hint: undefined,
		},
		{
			label: 'Average duration',
			value: formatFunctionDuration(summary.average_duration_ms),
			hint: durationHint,
		},
		{
			label: 'p50 ≈',
			value: formatFunctionDuration(summary.p50_duration_ms, summary.p50_overflow),
			hint: durationHint,
		},
		{
			label: 'p95 ≈',
			value: formatFunctionDuration(summary.p95_duration_ms, summary.p95_overflow),
			hint: durationHint,
		},
	]);
</script>

<dl class="grid grid-cols-3 gap-x-6 gap-y-5 sm:grid-cols-2">
	{#each cards as card (card.label)}
		<div>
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
			<dd class="mt-1 text-xl tabular-nums">{card.value}</dd>
		</div>
	{/each}
</dl>
