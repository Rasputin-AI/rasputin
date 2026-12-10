<script lang="ts">
	import { tick } from 'svelte';
	import type { FunctionListItem, FunctionListPayload, FunctionListSort } from '~core/data-types';
	import { InfiniteScroll, Tooltip } from '~ui/lib/components';
	import {
		functionListItemKey,
		functionListKeyEventDelta,
		moveFunctionListSelection,
	} from '../lib/function-list-selection';
	import FunctionRow from './function-row.svelte';

	interface Props {
		loadPage: (cursor?: string) => Promise<FunctionListPayload>;
		listKey: string;
		filtered: boolean;
		sort: FunctionListSort;
		selected: FunctionListItem | null;
		onSelect: (item: FunctionListItem) => void;
		onItemsChange?: (items: FunctionListItem[]) => void;
		unbounded?: boolean;
	}

	let {
		loadPage,
		listKey,
		filtered,
		sort,
		selected,
		onSelect,
		onItemsChange,
		unbounded = false,
	}: Props = $props();

	let listEl = $state<HTMLDivElement>();
	let items = $state<FunctionListItem[]>([]);

	const headerClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-default py-2 font-medium';

	const selectedKey = $derived(selected ? functionListItemKey(selected) : null);

	const onKeydown = (event: KeyboardEvent) => {
		const delta = functionListKeyEventDelta(event);
		if (delta === null) return;
		event.preventDefault();
		const next = moveFunctionListSelection(items, selected, delta);
		if (!next || (selected && functionListItemKey(next) === functionListItemKey(selected))) return;
		onSelect(next);
		void tick().then(() => {
			const row = listEl?.querySelector(
				`[data-function-key="${CSS.escape(functionListItemKey(next))}"]`,
			);
			row?.scrollIntoView({ block: 'nearest' });
			row?.querySelector('button')?.focus();
		});
	};
</script>

<div bind:this={listEl} class={['flex min-h-0 flex-col', !unbounded && 'flex-1']}>
	<InfiniteScroll
		class={[
			'[&>:not(table)]:px-6 [&>:not(table)]:py-3',
			!unbounded && 'no-scrollbar h-full min-h-0 flex-1 overflow-auto',
		]
			.filter(Boolean)
			.join(' ')}
		{loadPage}
		{listKey}
		initialLoadingMessage="Loading functions…"
		onItemsChange={(next: FunctionListItem[]) => {
			items = next;
			onItemsChange?.(next);
		}}
	>
		{#snippet children({ items: rows }: { items: FunctionListItem[] })}
			{#if rows.length === 0}
				<div class="py-6! text-left">
					<p class="text-sm text-foreground-light">{filtered ? 'No functions match these filters' : 'No functions yet'}</p>
					<p class="mt-1 text-xs text-foreground-lighter">
						{filtered ? 'Try another search or filter.' : 'Functions appear when they are observed in this period.'}
					</p>
				</div>
			{:else}
				<table class="w-full table-fixed border-separate border-spacing-0">
					<caption class="sr-only">Functions ordered by {{ calls: 'calls', average: 'average duration', failure: 'failure rate' }[sort]}, highest first.</caption>
					<thead>
						<tr class="text-left text-xs text-foreground-lighter">
							<th scope="col" class="pr-3 pl-6 {headerClass}">Function</th>
							<th
								scope="col"
								class="w-[20%] px-3 text-right {headerClass}"

								aria-sort={sort === 'calls' ? 'descending' : undefined}
							>
								<Tooltip
									label={sort === 'calls' ? 'Calls ↓' : 'Calls'}
									content="Calls started in the selected time range"
								/>
							</th>
							<th
								scope="col"
								class="w-[22%] px-3 text-right {headerClass}"

								aria-sort={sort === 'average' ? 'descending' : undefined}
							>
								<Tooltip
									label={sort === 'average' ? 'Average ↓' : 'Average'}
									content="Average time per call, including nested calls"
								/>
							</th>
							<th
								scope="col"
								class="w-[18%] px-3 pr-6 text-right {headerClass}"

								aria-sort={sort === 'failure' ? 'descending' : undefined}
							>
								<Tooltip
									label={sort === 'failure' ? 'Failed ↓' : 'Failed'}
									content="Percent of finished calls that failed"
								/>
							</th>
						</tr>
					</thead>
					<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
						{#each rows as item, index (`${item.logical_key}:${item.release ?? ''}`)}
							<FunctionRow
								{item}
								selected={selectedKey === functionListItemKey(item)}
								tabbable={selectedKey ? selectedKey === functionListItemKey(item) : index === 0}
								{onSelect}
								{onKeydown}
							/>
						{/each}
					</tbody>
				</table>
			{/if}
		{/snippet}
	</InfiniteScroll>
</div>
