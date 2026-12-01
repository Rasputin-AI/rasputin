<script lang="ts">
	import type { ExecutionTypeListItem } from '~core/data-types';
	import {
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredExecutionsTooltip,
	} from '../../functions/lib/format-function-metrics';
	import { formatExecutionTypeTitle } from '../lib';
	import { formatExecutionTypeLastSeen } from '../lib/format-execution-type-metadata';
	import ExecutionKindPill from './execution-kind-pill.svelte';

	interface Props {
		item: ExecutionTypeListItem;
	}

	let { item }: Props = $props();

	const title = $derived(formatExecutionTypeTitle(item));
</script>

<tr class="cursor-pointer text-foreground-default hover:[&>td]:bg-background-alternative/50">
	<td class="min-w-0 py-2.5 pl-3 align-middle">
		<div class="flex min-w-0 items-center gap-1.5">
			<span class="inline-flex shrink-0">
				<ExecutionKindPill kind={item.kind} />
			</span>
			<span class="truncate font-mono text-sm text-foreground-default" title={title}>{title}</span>
		</div>
	</td>
	<td class="px-3 py-2.5 text-right align-middle text-sm tabular-nums">
		{formatFunctionCount(item.started_executions)}
	</td>
	<td
		class="px-3 py-2.5 text-right align-middle text-sm tabular-nums"
		title={formatMeasuredExecutionsTooltip(item.duration_sample_count)}
	>
		{formatFunctionDuration(item.average_duration_ms)}
	</td>
	<td class="px-3 py-2.5 text-right align-middle text-sm tabular-nums">
		{formatFunctionFailureRate(item.failure_rate)}
	</td>
	<td class="py-2.5 pr-3 pl-4 text-right align-middle text-sm tabular-nums text-foreground-lighter">
		{formatExecutionTypeLastSeen(item.last_seen_at)}
	</td>
</tr>
