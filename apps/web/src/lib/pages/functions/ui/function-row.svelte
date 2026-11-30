<script lang="ts">
	import type { FunctionListItem } from '~core/data-types';
	import {
		formatFunctionCount,
		formatFunctionDuration,
		formatFunctionFailureRate,
		formatMeasuredCallsTooltip,
	} from '../lib/format-function-metrics';
	import { formatFunctionSourceLocation } from '../lib/format-function-source-location';
	import { functionListItemKey } from '../lib/function-list-selection';

	interface Props {
		item: FunctionListItem;
		selected: boolean;
		tabbable: boolean;
		onSelect: (item: FunctionListItem) => void;
		onKeydown: (event: KeyboardEvent) => void;
	}

	let { item, selected, tabbable, onSelect, onKeydown }: Props = $props();

	const sourceLocation = $derived(formatFunctionSourceLocation(item.path, item.source_range));
</script>

<tr
	class={[
		'cursor-pointer',
		selected
			? 'bg-brand-link/10 shadow-[inset_2px_0_0_var(--color-brand-link)]'
			: 'hover:bg-background-alternative',
	]}
	aria-selected={selected}
	data-function-key={functionListItemKey(item)}
	onclick={(event) => {
		onSelect(item);
		event.currentTarget.querySelector('button')?.focus();
	}}
>
	<td class="min-w-0 py-2 pr-3 pl-6 align-middle">
		<button
			type="button"
			class="block w-full min-w-0 cursor-pointer rounded text-left focus-visible:outline-2 focus-visible:outline-brand-link"
			tabindex={tabbable ? 0 : -1}
			onkeydown={onKeydown}
		>
			<p class="truncate font-mono text-sm text-foreground-default" title={item.binding_name ?? 'Anonymous function'}>
				{item.binding_name ?? 'Anonymous function'}
			</p>
			<p class="truncate text-xs text-foreground-lighter" title={sourceLocation}>
				{sourceLocation}
			</p>
		</button>
	</td>
	<td class="px-3 py-2 text-right align-middle text-sm tabular-nums" title={item.started_calls === null ? 'No data in the selected window' : undefined}>
		{formatFunctionCount(item.started_calls)}
	</td>
	<td class="px-3 py-2 text-right align-middle text-sm tabular-nums" title={formatMeasuredCallsTooltip(item.duration_sample_count)}>
		{formatFunctionDuration(item.average_duration_ms)}
	</td>
	<td
		class={[
			'px-3 py-2 pr-6 text-right align-middle text-sm tabular-nums',
			item.failure_rate !== null && item.failure_rate > 0 && 'text-error',
		]}
	>
		{formatFunctionFailureRate(item.failure_rate)}
	</td>
</tr>
