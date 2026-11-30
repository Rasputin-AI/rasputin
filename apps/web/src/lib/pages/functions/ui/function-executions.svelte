<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { FunctionExecution } from '~core/data-types';
	import { ExternalLinkSvg } from '~ui/lib/assets';
	import { formatExecutionTypeTitle } from '../../executions/lib/format-execution-type-title';
	import ExecutionKindPill from '../../executions/ui/execution-kind-pill.svelte';
	import {
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
	} from '../lib/format-function-metrics';

	interface Props {
		projectId: string;
		executions: FunctionExecution[];
		onSelect: (id: string) => void;
	}

	let { projectId, executions, onSelect }: Props = $props();

	const calledByLabel = $derived(
		executions.length === 1
			? 'Called by 1 execution'
			: `Called by ${executions.length} executions`,
	);

	const failureRate = (execution: FunctionExecution) => {
		const started = Number(BigInt(execution.started_calls));
		if (started === 0) return 0;
		return (Number(BigInt(execution.failed_calls)) / started) * 100;
	};
</script>

<section class="space-y-3" aria-label={calledByLabel}>
	<h3 class="text-sm font-medium">{calledByLabel}</h3>

	{#if executions.length === 0}
		<p class="text-sm text-foreground-lighter">No executions in this period</p>
	{:else}
		<div class="overflow-hidden rounded-md border border-border-default">
			<table class="w-full table-fixed border-collapse text-xs">
				<thead>
					<tr class="border-b border-border-default bg-background-alternative text-left">
						<th scope="col" class="px-3 py-2 font-medium text-foreground-light">Execution type</th>
						<th scope="col" class="w-[20%] px-3 py-2 text-right font-medium text-foreground-light">Calls</th>
						<th scope="col" class="w-[22%] px-3 py-2 text-right font-medium text-foreground-light">p95</th>
						<th
							scope="col"
							class="w-[18%] px-3 py-2 text-right font-medium text-foreground-light"
							title="Failure rate"
						>
							Failed
						</th>
					</tr>
				</thead>
				<tbody>
					{#each executions as execution (execution.id)}
						{@const title = formatExecutionTypeTitle(execution)}
						<tr
							class="cursor-pointer border-b border-border-muted last:border-b-0 hover:bg-background-overlay-hover"
							onclick={() => onSelect(execution.id)}
						>
							<td class="min-w-0 px-3 py-2">
								<div class="flex min-w-0 items-center gap-1.5">
									<span class="inline-flex shrink-0">
										<ExecutionKindPill kind={execution.kind} />
									</span>
									<span class="truncate" title={title}>{title}</span>
									<a
										href={ROUTES.web.dashboard.projectExecutionType(projectId, execution.id)}
										class="inline-flex shrink-0 text-foreground-lighter hover:text-brand-link"
										aria-label="Open in Executions: {title}"
										title="Open in Executions"
										onclick={(event) => event.stopPropagation()}
									>
										<ExternalLinkSvg class="size-3.5" />
									</a>
								</div>
							</td>
							<td class="px-3 py-2 text-right tabular-nums">{formatFunctionCount(execution.started_calls)}</td>
							<td class="px-3 py-2 text-right tabular-nums">
								{formatFunctionDuration(execution.p95_duration_ms, execution.p95_overflow)}
							</td>
							<td class="px-3 py-2 text-right tabular-nums">{formatFunctionFailureRate(failureRate(execution))}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
