<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { ExecutionTypeListItem } from '~core/data-types';
	import { InfiniteScroll } from '~ui/lib/components';
	import ExecutionTypeRow from './execution-type-row.svelte';

	type ListPage = (cursor?: string) => Promise<{
		items: ExecutionTypeListItem[];
		next_cursor: string | null;
	}>;

	interface Props {
		projectId: string;
		loadPage: ListPage;
		listKey: string;
		class?: string;
	}

	let { projectId, loadPage, listKey, class: className = '' }: Props = $props();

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
				<thead>
					<tr class="text-left text-xs text-foreground-lighter">
						<th class="pl-3 {headerCellClass}">Name</th>
						<th class="w-44 px-4 {headerCellClass}">Kind</th>
						<th class="w-28 pr-3 pl-4 text-right {headerCellClass}">Last seen</th>
					</tr>
				</thead>
				<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
					{#each items as item (`${item.environment}:${item.execution_key}`)}
						<!-- svelte-ignore node_invalid_placement_ssr -->
						<a
							class="contents"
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
