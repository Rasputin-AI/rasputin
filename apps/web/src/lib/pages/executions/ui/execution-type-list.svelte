<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { ExecutionTypeListItem, FunctionListSort } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { InfiniteScroll, Tooltip } from '~ui/lib/components';
	import { fetchExecutionTypes } from '../lib';
	import ExecutionTypeRow from './execution-type-row.svelte';

	interface Props {
		projectId: string;
		environment: Environment;
		sort: FunctionListSort;
		query: string;
		listKey: string;
		class?: string;
	}

	let { projectId, environment, sort, query, listKey, class: className = '' }: Props = $props();

	const loadPage = (cursor: string | undefined = undefined) =>
		fetchExecutionTypes(projectId, {
			environment,
			sort,
			cursor,
			q: query || undefined,
		});

	const headerCellClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-default pb-2 font-medium';
</script>

<InfiniteScroll
	class="no-scrollbar min-h-0 overflow-y-auto {className}"
	{loadPage}
	{listKey}
	initialLoadingMessage="Loading executions…"
>
	{#snippet children({ items }: { items: ExecutionTypeListItem[] })}
		{#if items.length === 0}
			<p class="text-sm text-foreground-lighter">No executions yet</p>
		{:else}
			<table class="w-full table-fixed border-separate border-spacing-0">
				<caption class="sr-only">Executions ordered by {{ calls: 'calls', average: 'average duration', failure: 'failure rate' }[sort]}, highest first.</caption>
				<thead>
					<tr class="text-left text-xs text-foreground-lighter">
						<th scope="col" class="pl-3 {headerCellClass}">Name</th>
						<th
							scope="col"
							class="w-[14%] px-3 text-right {headerCellClass}"

							aria-sort={sort === 'calls' ? 'descending' : undefined}
						>
							<Tooltip label={sort === 'calls' ? 'Calls ↓' : 'Calls'} content="Number of runs started" />
						</th>
						<th
							scope="col"
							class="w-[16%] px-3 text-right {headerCellClass}"

							aria-sort={sort === 'average' ? 'descending' : undefined}
						>
							<Tooltip
								label={sort === 'average' ? 'Average ↓' : 'Average'}
								content="Average time from start to finish"
							/>
						</th>
						<th
							scope="col"
							class="w-[14%] px-3 text-right {headerCellClass}"

							aria-sort={sort === 'failure' ? 'descending' : undefined}
						>
							<Tooltip
								label={sort === 'failure' ? 'Failure ↓' : 'Failure'}
								content="Percent of finished runs that failed"
							/>
						</th>
						<th scope="col" class="w-32 pr-3 pl-4 text-right {headerCellClass}">Last observed</th>
					</tr>
				</thead>
				<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
					{#each items as item (item.id)}
						<!-- svelte-ignore node_invalid_placement_ssr -->
						<a
							class="contents text-foreground-default"
							href={ROUTES.web.dashboard.projectExecutionType(projectId, item.id)}
						>
							<ExecutionTypeRow {item} />
						</a>
					{/each}
				</tbody>
			</table>
		{/if}
	{/snippet}
</InfiniteScroll>
