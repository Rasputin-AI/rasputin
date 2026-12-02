<script lang="ts">
	import type { ExecutionRecordingListItem } from '~core/data-types';
	import { InfiniteScroll, Tooltip } from '~ui/lib/components';
	import { fetchExecutionRecordings } from '../lib/fetch-execution-recordings';
	import ExecutionRecordingRow from './execution-recording-row.svelte';

	interface Props {
		projectId: string;
		executionTypeId: string;
		listKey: string;
		retentionDays: number;
		liveStamp?: number;
		onOpenRecording: (id: string) => void;
	}

	let { projectId, executionTypeId, listKey, retentionDays, liveStamp, onOpenRecording }: Props =
		$props();

	const headerCellClass =
		'sticky top-0 z-10 border-b border-border-default bg-background-alternative py-2 font-medium';

	const loadPage = (cursor: string | undefined) =>
		fetchExecutionRecordings(projectId, executionTypeId, cursor);
</script>

<section class="space-y-3" aria-label="Recordings">
	<h2 class="flex items-center gap-1.5 text-base font-medium">
		Recordings
		<Tooltip content="Recordings get deleted after {retentionDays} days" />
	</h2>
	<div class="overflow-hidden rounded-md border border-border-default">
		<InfiniteScroll
			class="no-scrollbar max-h-80 overflow-y-auto [&>:not(table)]:px-4 [&>:not(table)]:py-3"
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
								<th scope="col" class="pl-4 pr-6 {headerCellClass}">Recorded at</th>
								<th scope="col" class="w-44 px-6 {headerCellClass}">Release</th>
								<th scope="col" class="w-32 px-6 text-right {headerCellClass}">Status</th>
								<th scope="col" class="w-40 pr-4 pl-6 text-right {headerCellClass}">Duration</th>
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
	</div>
</section>
