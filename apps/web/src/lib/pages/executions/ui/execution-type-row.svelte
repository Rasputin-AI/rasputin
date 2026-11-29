<script lang="ts">
	import type { ExecutionTypeListItem } from '~core/data-types';
	import { formatExecutionTypeTitle } from '../lib';
	import { formatExecutionTypeLastSeen } from '../lib/format-execution-type-metadata';
	import ExecutionKindPill from './execution-kind-pill.svelte';

	interface Props {
		item: ExecutionTypeListItem;
	}

	let { item }: Props = $props();
</script>

<tr class="cursor-pointer hover:[&>td]:bg-background-alternative/50">
	<td class="py-2.5 pl-3 align-middle">
		<p class="truncate font-mono text-sm text-foreground-default">
			{formatExecutionTypeTitle(item)}
		</p>
	</td>
	<td class="px-4 py-2.5 align-middle">
		<ExecutionKindPill kind={item.kind} />
	</td>
	<td class="py-2.5 pr-3 pl-4 text-right align-middle text-sm tabular-nums text-foreground-lighter">
		{formatExecutionTypeLastSeen(item.last_seen_at)}
	</td>
</tr>
