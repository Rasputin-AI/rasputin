<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { FunctionExecution } from '~core/data-types';
	import { ExternalLinkSvg } from '~ui/lib/assets';
	import { formatExecutionTypeTitle } from '../../executions/lib/format-execution-type-title';
	import ExecutionKindPill from '../../executions/ui/execution-kind-pill.svelte';
	import {
		CALLS_PER_EXECUTION_TOOLTIP,
		formatCallsPerExecution,
		formatFunctionCount,
		formatFunctionDuration,
	} from '../lib/format-function-metrics';

	interface Props {
		projectId: string;
		executions: FunctionExecution[];
		selectedExecutionId: string | null;
		onSelect: (id: string) => void;
	}

	let { projectId, executions, selectedExecutionId, onSelect }: Props = $props();

	const headerClass = 'sticky top-0 z-10 bg-background-default pb-1 font-medium';
</script>

<section class="space-y-3" aria-label="Executions">
	<h3 class="text-sm font-medium">Executions</h3>

	{#if executions.length === 0}
		<p class="text-sm text-foreground-lighter">No executions in this period</p>
	{:else}
		<div class="max-h-64 overflow-auto">
			<table class="w-full min-w-xl table-fixed border-separate border-spacing-x-0 border-spacing-y-2 text-xs">
				<thead>
					<tr class="text-left text-foreground-lighter">
						<th scope="col" class={headerClass}>Execution</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}">Function calls</th>
						<th
							scope="col"
							class="w-28 px-3 text-right {headerClass}"
							title={CALLS_PER_EXECUTION_TOOLTIP}
						>
							Calls / execution
						</th>
						<th scope="col" class="w-24 px-3 text-right {headerClass}">Failed calls</th>
						<th scope="col" class="w-24 px-3 text-right {headerClass}">p95 ≈</th>
						<th scope="col" class="w-10 {headerClass}"></th>
					</tr>
				</thead>
				<tbody>
					{#each executions as execution (execution.id)}
						{@const title = formatExecutionTypeTitle(execution)}
						<tr class={selectedExecutionId === execution.id ? '[&_td]:bg-brand-link/10' : '[&_td]:bg-background-surface-100 hover:[&_td]:bg-background-overlay-hover'}>
							<td class="px-3">
								<button
									type="button"
									class="flex w-full cursor-pointer items-center gap-2 py-2 text-left font-medium hover:text-brand-link focus-visible:outline-2 focus-visible:outline-brand-link"
									aria-pressed={selectedExecutionId === execution.id}
									onclick={() => onSelect(execution.id)}
								>
									<span class="inline-flex shrink-0 whitespace-nowrap">
										<ExecutionKindPill kind={execution.kind} />
									</span>
									<span class="truncate">{title}</span>
								</button>
							</td>
							<td class="px-3 py-2.5 text-right tabular-nums">{formatFunctionCount(execution.started_calls)}</td>
							<td class="px-3 py-2.5 text-right tabular-nums">{formatCallsPerExecution(execution.average_calls_per_execution)}</td>
							<td class="px-3 py-2.5 text-right tabular-nums">{formatFunctionCount(execution.failed_calls)}</td>
							<td class="px-3 py-2.5 text-right tabular-nums">{formatFunctionDuration(execution.p95_duration_ms, execution.p95_overflow)}</td>
							<td class="px-1.5 text-center">
								<a
									href={ROUTES.web.dashboard.projectExecutionType(projectId, execution.id)}
									class="inline-flex size-7 items-center justify-center rounded text-foreground-lighter transition-colors hover:bg-brand-link/20 hover:text-brand-link focus-visible:outline-2 focus-visible:outline-brand-link"
									aria-label="Open execution: {title}"
									title="Open execution"
								>
									<ExternalLinkSvg class="size-3.5" />
								</a>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<style>
	tbody td {
		border-block: 1px solid var(--color-border-default);
	}

	tbody td:first-child {
		border-left: 1px solid var(--color-border-default);
		border-radius: 0.375rem 0 0 0.375rem;
	}

	tbody td:last-child {
		border-right: 1px solid var(--color-border-default);
		border-radius: 0 0.375rem 0.375rem 0;
	}
</style>
