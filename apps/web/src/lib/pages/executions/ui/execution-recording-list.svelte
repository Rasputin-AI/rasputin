<script lang="ts">
	import type { ExecutionRecordingListItem } from '~core/data-types';
	import { InfiniteScroll } from '~ui/lib/components';
	import { fetchExecutionRecordings } from '../lib/fetch-execution-recordings';
	import ExecutionRecordingRow from './execution-recording-row.svelte';

	interface Props {
		projectId: string;
		executionTypeId: string;
		listKey: string;
		liveStamp?: number;
		onOpenRecording: (id: string) => void;
	}

	let { projectId, executionTypeId, listKey, liveStamp, onOpenRecording }: Props = $props();

	const headerCellClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-default pb-2 font-medium';

	const loadPage = (cursor: string | undefined) =>
		fetchExecutionRecordings(projectId, executionTypeId, cursor);
</script>

<InfiniteScroll
	class="min-h-0"
	{loadPage}
	{listKey}
	{liveStamp}
	initialLoadingMessage="Loading recordings…"
>
	{#snippet children({ items }: { items: ExecutionRecordingListItem[] })}
		{#if items.length === 0}
			<p class="text-sm text-foreground-lighter">No recordings yet.</p>
		{:else}
			<table class="w-full table-fixed border-separate border-spacing-0">
				<thead>
					<tr class="text-left text-xs text-foreground-lighter">
						<th class="w-28 pl-3 {headerCellClass}">Outcome</th>
						<th class="px-4 {headerCellClass}">Kind</th>
						<th class="w-20 px-4 {headerCellClass}">Status</th>
						<th class="w-24 px-4 {headerCellClass}">Duration</th>
						<th class="w-24 pr-3 pl-4 text-right {headerCellClass}">When</th>
					</tr>
				</thead>
				<tbody class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default">
					{#each items as recording (recording.id)}
						<ExecutionRecordingRow {recording} onclick={() => onOpenRecording(recording.id)} />
					{/each}
				</tbody>
			</table>
		{/if}
	{/snippet}
</InfiniteScroll>
