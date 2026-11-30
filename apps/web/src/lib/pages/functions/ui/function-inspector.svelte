<script lang="ts">
	import type { FunctionListItem, FunctionListRange } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import type { FunctionHistoryKind } from '../lib/build-function-history';
	import { createFunctionInspectorData } from '../lib/function-inspector-data.svelte';
	import FunctionExecutions from './function-executions.svelte';
	import FunctionHistoryChart from './function-history-chart.svelte';
	import FunctionInfo from './function-info.svelte';
	import FunctionMetrics from './function-metrics.svelte';

	interface Props {
		projectId: string;
		item: FunctionListItem | null;
		environment: Environment;
		range: FunctionListRange;
		from?: string;
		to?: string;
		executionTypeId?: string;
		emptyTitle?: string;
		emptyDescription?: string;
	}

	let {
		projectId,
		item,
		environment,
		range,
		from,
		to,
		executionTypeId,
		emptyTitle = 'Select a function',
		emptyDescription = 'Choose one from the list to inspect metrics and callers.',
	}: Props = $props();

	const inspector = createFunctionInspectorData(() => ({
		projectId,
		item,
		environment,
		range,
		from,
		to,
		executionTypeId,
	}));

	let historyKind = $state<FunctionHistoryKind>('duration');

	const selectedExecution = $derived(
		inspector.detail?.executions.find(
			(execution) => execution.id === inspector.selectedExecutionId,
		),
	);

	const narrowedToExecution = $derived(
		Boolean(
			selectedExecution &&
				inspector.detail &&
				inspector.detail.execution_type_id !== selectedExecution.id,
		),
	);
</script>

<div class="h-full min-h-0" aria-busy={inspector.loading}>
	{#if !item}
		{#if emptyTitle}
			<div class="flex h-full flex-col items-center justify-center py-10 text-center">
				<p class="text-sm text-foreground-light">{emptyTitle}</p>
				<p class="mt-1 text-xs text-foreground-lighter">{emptyDescription}</p>
			</div>
		{/if}
	{:else}
		<div class="space-y-6 pb-4">
			<FunctionInfo {item} detail={inspector.detail} sourcePath={inspector.sourcePath} />

			{#if inspector.loading}
				<p class="flex items-center gap-2 text-sm text-foreground-lighter" role="status">
					<LoadingSpinnerSvg class="size-3.5" />Loading history…
				</p>
			{:else if inspector.errorMessage}
				<div class="space-y-3">
					<p role="alert" class="text-sm text-error">{inspector.errorMessage}</p>
					<Button sm onclick={() => inspector.retryLoad()}>Try again</Button>
				</div>
			{:else if inspector.detail}
				<FunctionMetrics
					detail={inspector.detail}
					metrics={inspector.metrics}
					{range}
					loading={inspector.scopedLoading}
					errorMessage={inspector.scopedError}
					{selectedExecution}
					onClear={() => inspector.clearExecution()}
					onRetry={() => inspector.retryScoped()}
				/>
				{#if inspector.metrics}
					<FunctionHistoryChart
						detail={inspector.metrics}
						kind={historyKind}
						onKindChange={(next) => (historyKind = next)}
					/>
				{/if}
				{#if !narrowedToExecution}
					<FunctionExecutions
						{projectId}
						executions={inspector.detail.executions}
						onSelect={(id) => inspector.selectExecution(id)}
					/>
				{/if}
			{/if}
		</div>
	{/if}
</div>
