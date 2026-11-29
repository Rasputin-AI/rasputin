<script lang="ts">
	import type { FunctionListItem, FunctionListPayload, FunctionListSort } from '~core/data-types';
	import { InfiniteScroll } from '~ui/lib/components';
	import FunctionRow from './function-row.svelte';

	interface Props {
		loadPage: (cursor?: string) => Promise<FunctionListPayload>;
		listKey: string;
		filtered: boolean;
		sort: FunctionListSort;
		onSelect: (item: FunctionListItem) => void;
	}

	let { loadPage, listKey, filtered, sort, onSelect }: Props = $props();

	const headerClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-default pb-2 font-medium';
</script>

<InfiniteScroll
	class="no-scrollbar min-h-0 flex-1 overflow-auto"
	{loadPage}
	{listKey}
	initialLoadingMessage="Loading functions…"
>
	{#snippet children({ items }: { items: FunctionListItem[] })}
		{#if items.length === 0}
			<div class="py-10 text-center">
				<p class="text-sm text-foreground-light">{filtered ? 'No functions match these filters' : 'No functions yet'}</p>
				<p class="mt-1 text-xs text-foreground-lighter">
					{filtered ? 'Try another search or activity filter.' : 'Functions appear when your SDK reports their declarations.'}
				</p>
			</div>
		{:else}
			<table class="w-full min-w-240 table-fixed border-separate border-spacing-0">
				<caption class="sr-only">Functions ordered by {{ calls: 'calls', average: 'average duration' }[sort]}, highest first.</caption>
				<thead>
					<tr class="text-left text-xs text-foreground-lighter">
						<th scope="col" class="pl-3 {headerClass}">Function</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}" title="Invocations started in the selected window" aria-sort={sort === 'calls' ? 'descending' : undefined}>Calls {sort === 'calls' ? '↓' : ''}</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}" title="Average inclusive wall duration" aria-sort={sort === 'average' ? 'descending' : undefined}>Average {sort === 'average' ? '↓' : ''}</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}" title="Approximate p95 inclusive wall duration">p95 ≈</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}" title="Failed invocations, not failed requests">Failed calls</th>
						<th scope="col" class="w-28 px-3 text-right {headerClass}" title="Failed calls divided by completed calls">Failure rate</th>
						<th scope="col" class="w-32 pr-3 pl-3 text-right {headerClass}" title="Most recent metric minute in the selected window">Last observed</th>
					</tr>
				</thead>
				<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
					{#each items as item (`${item.logical_key}:${item.release ?? ''}`)}
						<FunctionRow {item} {onSelect} />
					{/each}
				</tbody>
			</table>
		{/if}
	{/snippet}
</InfiniteScroll>
