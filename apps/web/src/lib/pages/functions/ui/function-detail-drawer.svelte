<script lang="ts">
	import type { FunctionDetail, FunctionListItem, FunctionListRange } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Button, Drawer } from '~ui/lib/components';
	import { fetchFunctionDetail } from '../lib/fetch-function-detail';
	import FunctionExecutions from './function-executions.svelte';
	import FunctionMetrics from './function-metrics.svelte';
	import FunctionSource from './function-source.svelte';

	interface Props {
		projectId: string;
		item: FunctionListItem;
		environment: Environment;
		range: FunctionListRange;
		to?: string;
		from?: string;
		executionTypeId?: string;
		onClose: () => void;
	}

	let { projectId, item, environment, range, to, from, executionTypeId, onClose }: Props = $props();

	let detail = $state<FunctionDetail | null>(null);
	let loading = $state(true);
	let errorMessage = $state<string | null>(null);
	let retry = $state(0);
	let selectedExecutionId = $state<string | null>(null);

	$effect(() => {
		retry;
		let cancelled = false;
		loading = true;
		detail = null;
		errorMessage = null;
		selectedExecutionId = executionTypeId ?? null;

		void fetchFunctionDetail(projectId, item.logical_key, {
			environment,
			range,
			release: item.release ?? undefined,
			executionTypeId,
			to,
			from,
		})
			.then((payload) => {
				if (!cancelled) detail = payload;
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					errorMessage = error instanceof Error ? error.message : 'Failed to load function';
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

<Drawer
	open
	onClose={onClose}
	title={item.binding_name ?? 'Anonymous function'}
	class="[&_h2]:break-all"
	widthClass="w-[min(48rem,100vw)]"
	bodyClass="px-6 py-5 sm:px-5"
>
	<div class="space-y-5">
		{#if loading}
			<p class="flex items-center gap-2 text-sm text-foreground-lighter" role="status">
				<LoadingSpinnerSvg class="size-3.5" />Loading history…
			</p>
		{:else if errorMessage}
			<div class="space-y-3">
				<p role="alert" class="text-sm text-error">{errorMessage}</p>
				<Button sm onclick={() => retry++}>Try again</Button>
			</div>
		{:else if detail}
			<FunctionSource {projectId} {detail} />

			<FunctionExecutions
				{projectId}
				executions={detail.executions}
				{selectedExecutionId}
				onSelect={(id) => {
					selectedExecutionId = selectedExecutionId === id ? (executionTypeId ?? null) : id;
				}}
			/>

			<FunctionMetrics
				{projectId}
				{detail}
				{environment}
				{range}
				{selectedExecutionId}
				onClear={() => (selectedExecutionId = executionTypeId ?? null)}
			/>
		{/if}
	</div>
</Drawer>
