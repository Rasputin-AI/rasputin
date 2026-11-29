<script lang="ts">
	import type { FunctionListItem } from '~core/data-types';
	import {
		formatCallsPerExecution,
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredCallsTooltip,
	} from '../../functions/lib/format-function-metrics';

	interface Props {
		item: FunctionListItem;
		onSelect: (item: FunctionListItem) => void;
	}

	let { item, onSelect }: Props = $props();

	const sourceLocation = $derived(
		item.path && item.source_range
			? `${item.path}:${item.source_range.start_line}:${item.source_range.start_column}`
			: (item.path ?? 'Source location unavailable'),
	);

	const durationHint = $derived(formatMeasuredCallsTooltip(item.duration_sample_count));
</script>

<tr class="hover:bg-background-alternative">
	<td class="py-3 pr-4 pl-3 align-middle">
		<button
			type="button"
			class="block w-full min-w-0 cursor-pointer rounded text-left focus-visible:outline-2 focus-visible:outline-brand-link"
			aria-haspopup="dialog"
			onclick={() => onSelect(item)}
		>
			<p
				class="truncate font-mono text-sm text-foreground-default"
				title={item.binding_name ?? 'Anonymous function'}
			>
				{item.binding_name ?? 'Anonymous function'}
			</p>
			<p class="truncate text-xs text-foreground-lighter" title={sourceLocation}>
				{sourceLocation}
			</p>
			{#if item.release}
				<p class="mt-0.5 text-xs text-foreground-lighter">
					Release scoped · {item.release.slice(0, 7)}
				</p>
			{/if}
		</button>
	</td>
	<td class="px-3 py-3 text-right align-middle text-sm tabular-nums" title={durationHint}>
		{formatFunctionDuration(item.average_duration_ms)}
	</td>
	<td class="px-3 py-3 text-right align-middle text-sm tabular-nums" title={durationHint}>
		{formatFunctionDuration(item.p95_duration_ms, item.p95_overflow)}
	</td>
	<td
		class="px-3 py-3 text-right align-middle text-sm tabular-nums"
		title={item.started_calls === null ? 'No data in the selected window' : undefined}
	>
		{formatFunctionCount(item.started_calls)}
	</td>
	<td class="px-3 py-3 text-right align-middle text-sm tabular-nums">
		{formatCallsPerExecution(item.average_calls_per_execution)}
	</td>
	<td class="py-3 pr-3 pl-3 text-right align-middle text-sm tabular-nums">
		{formatFunctionFailureRate(item.failure_rate)}
	</td>
</tr>
