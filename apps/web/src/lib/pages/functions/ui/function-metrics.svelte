<script lang="ts">
	import type { FunctionDetail, FunctionExecution, FunctionListRange } from '~core/data-types';
	import { CloseRoundedSvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { formatExecutionTypeTitle } from '../../executions/lib/format-execution-type-title';
	import { functionRangePeriodLabel } from '../lib/function-range-options';
	import FunctionMetricSummary from './function-metric-summary.svelte';

	interface Props {
		detail: FunctionDetail;
		metrics: FunctionDetail | null;
		range: FunctionListRange;
		loading: boolean;
		errorMessage: string | null;
		selectedExecution: FunctionExecution | undefined;
		onClear: () => void;
		onRetry: () => void;
	}

	let {
		detail,
		metrics,
		range,
		loading,
		errorMessage,
		selectedExecution,
		onClear,
		onRetry,
	}: Props = $props();

	const periodLabel = $derived(functionRangePeriodLabel(range));
	const summary = $derived(metrics?.summary);

	const showFilter = $derived(
		Boolean(selectedExecution && detail.execution_type_id !== selectedExecution.id),
	);

	const callerTitle = $derived(
		showFilter && selectedExecution ? formatExecutionTypeTitle(selectedExecution) : 'all callers',
	);
</script>

<section class="space-y-3" aria-label="Function metrics" aria-busy={loading}>
	<h3 class="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-foreground-lighter">
		<span>Metrics for</span>
		{#if showFilter && selectedExecution}
			<button
				type="button"
				class="inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-md border border-brand-link bg-brand-link/10 px-1.5 py-0.5 font-mono text-xs text-brand-link shadow-[0_0_10px_color-mix(in_srgb,var(--color-brand-link)_55%,transparent)] hover:bg-brand-link/15"
				aria-label="Clear execution filter: {callerTitle}"
				title="Show all callers"
				onclick={onClear}
			>
				<span class="truncate">{callerTitle}</span>
				<CloseRoundedSvg class="size-3 shrink-0" />
			</button>
		{:else}
			<span>{callerTitle}</span>
		{/if}
		<span>· {periodLabel}</span>
	</h3>

	{#if loading}
		<p class="flex items-center gap-2 text-sm text-foreground-lighter" role="status">
			<LoadingSpinnerSvg class="size-3.5" />Loading metrics…
		</p>
	{:else if errorMessage}
		<div class="space-y-3">
			<p role="alert" class="text-sm text-error">{errorMessage}</p>
			<Button sm onclick={onRetry}>Try again</Button>
		</div>
	{:else if metrics && summary}
		<FunctionMetricSummary {summary} />
	{/if}
</section>
