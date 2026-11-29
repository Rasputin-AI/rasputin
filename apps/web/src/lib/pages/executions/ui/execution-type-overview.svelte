<script lang="ts">
	import type {
		ExecutionTypeDetail,
		ExecutionTypeMetrics,
		FunctionListRange,
	} from '~core/data-types';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { fetchExecutionMetrics } from '../lib/fetch-execution-metrics';
	import ExecutionMetricSummary from './execution-metric-summary.svelte';
	import ExecutionVolumeChart from './execution-volume-chart.svelte';

	interface Props {
		projectId: string;
		detail: ExecutionTypeDetail;
		range: FunctionListRange;
		to: string;
	}

	let { projectId, detail, range, to }: Props = $props();

	let metrics = $state.raw<ExecutionTypeMetrics | null>(null);
	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let retry = $state(0);

	$effect(() => {
		retry;
		const executionTypeId = detail.id;
		let cancelled = false;
		loading = true;
		metrics = null;
		errorMessage = null;

		void fetchExecutionMetrics(projectId, executionTypeId, { range, to })
			.then((payload) => {
				if (!cancelled) metrics = payload;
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

<div class="space-y-8" aria-busy={loading}>
	{#if loading}
		<p class="flex items-center gap-2 text-sm text-foreground-lighter" role="status">
			<LoadingSpinnerSvg class="size-3.5" />Loading metrics…
		</p>
	{:else if errorMessage}
		<div class="space-y-3">
			<p role="alert" class="text-sm text-error">{errorMessage}</p>
			<Button sm onclick={() => retry++}>Try again</Button>
		</div>
	{:else if metrics}
		<ExecutionMetricSummary summary={metrics.summary} />
		<ExecutionVolumeChart {metrics} {range} />
	{/if}
</div>
