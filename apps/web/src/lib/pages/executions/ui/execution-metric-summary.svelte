<script lang="ts">
	import type { ExecutionMetricSummary } from '~core/data-types';
	import { Tooltip } from '~ui/lib/components';
	import {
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
			label: 'Average duration',
			value: formatFunctionDuration(summary.average_duration_ms),
			hint: durationHint,
		},
		{
			label: 'p95 ≈',
			value: formatFunctionDuration(summary.p95_duration_ms, summary.p95_overflow),
			hint: durationHint,
		},
		{
			label: 'p99 ≈',
			value: formatFunctionDuration(summary.p99_duration_ms, summary.p99_overflow),
			hint: durationHint,
		},
		{
			label: 'Failure rate',
			value: formatFunctionFailureRate(summary.failure_rate),
			hint: undefined,
		},
	]);
</script>

<dl class="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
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
