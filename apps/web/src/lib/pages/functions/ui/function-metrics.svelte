<script lang="ts">
	import type { FunctionDetail, FunctionListRange } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { CloseRoundedSvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { formatExecutionTypeTitle } from '../../executions/lib/format-execution-type-title';
	import { fetchFunctionDetail } from '../lib/fetch-function-detail';
	import { functionRangePeriodLabel } from '../lib/function-range-options';
	import FunctionHistoryChart from './function-history-chart.svelte';
	import FunctionMetricSummary from './function-metric-summary.svelte';

	interface Props {
		projectId: string;
		detail: FunctionDetail;
		environment: Environment;
		range: FunctionListRange;
		selectedExecutionId: string | null;
		onClear: () => void;
	}

	let { projectId, detail, environment, range, selectedExecutionId, onClear }: Props = $props();

	let scopedDetail = $state<FunctionDetail | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let retry = $state(0);

	const metrics = $derived.by(() => {
		if (!selectedExecutionId) return detail;
		if (detail.execution_type_id === selectedExecutionId) return detail;

		return scopedDetail?.execution_type_id === selectedExecutionId ? scopedDetail : null;
	});

	const summary = $derived(metrics?.summary);

	const selectedExecution = $derived(
		detail.executions.find((execution) => execution.id === selectedExecutionId),
	);

	const periodLabel = $derived(functionRangePeriodLabel(range));

	$effect(() => {
		retry;
		scopedDetail = null;
		errorMessage = null;
		loading = false;

		if (!selectedExecutionId) return;
		if (detail.execution_type_id === selectedExecutionId) return;

		let cancelled = false;
		loading = true;

		void fetchFunctionDetail(projectId, detail.function.logical_key, {
			environment,
			range,
			executionTypeId: selectedExecutionId,
			release:
				detail.function.identity_kind === 'release_scoped' ? detail.source_release : undefined,
			to: new Date(detail.to).toISOString(),
			from: new Date(detail.from).toISOString(),
		})
			.then((payload) => {
				if (!cancelled) scopedDetail = payload;
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					errorMessage = error instanceof Error ? error.message : 'Failed to load metrics';
				}
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});
</script>

<section class="space-y-5 border-t border-border-default pt-5" aria-label="Function metrics" aria-busy={loading}>
	<div class="flex flex-wrap items-center gap-3">
		<h3 class="text-sm font-medium">Metrics for the {periodLabel}</h3>

		{#if selectedExecution && detail.execution_type_id !== selectedExecutionId}
			<button
				type="button"
				class="inline-flex min-w-0 max-w-full items-center gap-2 rounded border border-border-default px-2 py-1 text-xs hover:bg-background-light"
				aria-label="Clear execution filter"
				title={formatExecutionTypeTitle(selectedExecution)}
				onclick={onClear}
			>
				<span class="truncate">{formatExecutionTypeTitle(selectedExecution)}</span>
				<CloseRoundedSvg class="size-3 shrink-0" />
			</button>
		{/if}
	</div>

	{#if loading}
		<p class="flex items-center gap-2 text-sm text-foreground-lighter" role="status">
			<LoadingSpinnerSvg class="size-3.5" />Loading metrics…
		</p>
	{:else if errorMessage}
		<div class="space-y-3">
			<p role="alert" class="text-sm text-error">{errorMessage}</p>
			<Button sm onclick={() => retry++}>Try again</Button>
		</div>
	{:else if metrics && summary}
		<FunctionMetricSummary
			{summary}
			callsPerExecution={metrics.execution_type_id
				? metrics.average_calls_per_execution
				: undefined}
		/>

		<div class="space-y-6 border-t border-border-default pt-5">
			<FunctionHistoryChart detail={metrics} kind="calls" />
			<FunctionHistoryChart detail={metrics} kind="duration" />
			<FunctionHistoryChart detail={metrics} kind="failures" />
		</div>

		<div class="space-y-2 border-t border-border-default pt-4">
			<h3 class="text-xs text-foreground-lighter">Observed releases</h3>
			<div class="flex flex-wrap gap-2 font-mono text-xs">
				{#each metrics.observed_releases as release (release)}
					<span class="rounded border border-border-default px-2 py-1">{release.slice(0, 7)}</span>
				{:else}<span class="text-foreground-lighter">None in this window</span>{/each}
			</div>
		</div>
	{/if}
</section>
