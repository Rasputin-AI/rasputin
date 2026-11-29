<script lang="ts">
	import type { FunctionListItem, FunctionListPayload, FunctionListSort } from '~core/data-types';
	import type { RuntimeExecutionKind } from '~db/schemas';
	import { InfiniteScroll } from '~ui/lib/components';
	import { formatExecutionActivityNoun } from '../lib/format-execution-type-title';
	import ExecutionTypeFunctionRow from './execution-type-function-row.svelte';

	interface Props {
		loadPage: (cursor?: string) => Promise<FunctionListPayload>;
		listKey: string;
		sort: FunctionListSort;
		kind: RuntimeExecutionKind;
		onSelect: (item: FunctionListItem) => void;
	}

	let { loadPage, listKey, sort, kind, onSelect }: Props = $props();

	const headerClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-default pt-4 pb-2 font-medium';

	const sortCaption = $derived(
		{
			calls: 'calls',
			average: 'average duration',
		}[sort],
	);
</script>

<InfiniteScroll
	class="min-h-0 mt-4"
	{loadPage}
	{listKey}
	initialLoadingMessage="Loading functions…"
>
	{#snippet children({ items }: { items: FunctionListItem[] })}
		{#if items.length === 0}
			<div class="py-10 text-center">
				<p class="text-sm text-foreground-light">No function activity in this period</p>
				<p class="mt-1 text-xs text-foreground-lighter">
					Functions appear here after this {formatExecutionActivityNoun(kind)} runs with metrics enabled.
				</p>
			</div>
		{:else}
			<table class="w-full min-w-240 table-fixed border-separate border-spacing-0">
				<caption class="sr-only">Functions ordered by {sortCaption}, highest first.</caption>
				<thead>
					<tr class="text-left text-xs text-foreground-lighter">
						<th scope="col" class="pl-3 {headerClass}">Function</th>
						<th
							scope="col"
							class="w-24 px-3 text-right {headerClass}"
							title="Average inclusive wall duration from measured calls"
							aria-sort={sort === 'average' ? 'descending' : undefined}
						>
							Average {sort === 'average' ? '↓' : ''}
						</th>
						<th
							scope="col"
							class="w-24 px-3 text-right {headerClass}"
							title="Approximate p95 inclusive wall duration from measured calls"
						>
							p95 ≈
						</th>
						<th
							scope="col"
							class="w-24 px-3 text-right {headerClass}"
							title="Invocations started in the selected window"
							aria-sort={sort === 'calls' ? 'descending' : undefined}
						>
							Calls {sort === 'calls' ? '↓' : ''}
						</th>
						<th
							scope="col"
							class="w-32 px-3 text-right {headerClass}"
							title="Function calls divided by execution starts in the selected period, including executions that skip this function"
						>
							Calls / execution
						</th>
						<th
							scope="col"
							class="w-28 pr-3 pl-3 text-right {headerClass}"
							title="Failed calls divided by completed calls"
						>
							Failure rate
						</th>
					</tr>
				</thead>
				<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
					{#each items as item (`${item.logical_key}:${item.release ?? ''}`)}
						<ExecutionTypeFunctionRow {item} {onSelect} />
					{/each}
				</tbody>
			</table>
		{/if}
	{/snippet}
</InfiniteScroll>
