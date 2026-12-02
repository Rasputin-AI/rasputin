<script lang="ts">
	import type {
		ExecutionTypeDetail,
		ExecutionTypeMetrics,
		FunctionListRange,
	} from '~core/data-types';
	import { Button } from '~ui/lib/components';
	import type { FunctionHistoryKind } from '../../functions/lib/build-function-history';
	import { fetchExecutionMetrics } from '../lib/fetch-execution-metrics';
	import ExecutionHistoryChart from './execution-history-chart.svelte';
	import ExecutionMetricSummary from './execution-metric-summary.svelte';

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
	let historyKind = $state<FunctionHistoryKind>('duration');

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

<div class={['space-y-6', loading && 'min-h-[320px]']} aria-busy={loading}>
	{#if loading}
		<dl class="grid grid-cols-4 gap-2" role="status" aria-label="Loading metrics">
			{#each [0, 1, 2, 3] as card (card)}
				<div
					class="min-w-0 rounded-md border border-border-default bg-background-surface-100 px-3 py-2.5"
				>
					<div
						class="h-4 w-16 animate-pulse rounded bg-background-alternative motion-reduce:animate-none"
					></div>
					<div
						class="mt-1 h-8 w-20 animate-pulse rounded bg-background-alternative motion-reduce:animate-none"
					></div>
				</div>
			{/each}
		</dl>
		<div class="space-y-3">
			<div
				class="inline-flex gap-[2px] rounded-md border border-border-default bg-background-default p-[3px]"
			>
				{#each [0, 1, 2] as tab (tab)}
					<div
						class="h-[22px] w-16 animate-pulse rounded bg-background-alternative motion-reduce:animate-none"
					></div>
				{/each}
			</div>
			<div
				class="h-[180px] animate-pulse rounded-md bg-background-alternative motion-reduce:animate-none"
			></div>
		</div>
	{:else if errorMessage}
		<div class="space-y-3">
			<p role="alert" class="text-sm text-error">{errorMessage}</p>
			<Button sm onclick={() => retry++}>Try again</Button>
		</div>
	{:else if metrics}
		<ExecutionMetricSummary summary={metrics.summary} />
		<ExecutionHistoryChart
			{metrics}
			kind={historyKind}
			onKindChange={(next) => (historyKind = next)}
		/>
	{/if}
</div>
