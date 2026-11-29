<script lang="ts">
	import {
		type RuntimeReplayCallNode,
		replayCallHonestyNote,
		replayCallTimingLabel,
		replaySuppressedTimingLabel,
	} from '~core/lib/runtime-replay';
	import { CheckSvg, ExclamationCircleSvg } from '~ui/lib/assets';
	import { presentCallDrawerItems } from '../lib';
	import RuntimeReplayCallsNode from './runtime-replay-calls-node.svelte';

	interface Props {
		call: RuntimeReplayCallNode;
		depth: number;
		selectedKey: string | null;
		onSelect: (key: string) => void;
	}

	let { call, depth, selectedKey, onSelect }: Props = $props();

	const items = $derived(presentCallDrawerItems(call));
	const selected = $derived(call.key === selectedKey);
	const honesty = $derived(replayCallHonestyNote(call));
	const timing = $derived(replayCallTimingLabel(call.durationMs, call.outcome));
</script>

<button
	type="button"
	tabindex="-1"
	class={[
		'flex w-full items-center gap-2 rounded-md py-1 pr-2 text-left text-[12.5px]',
		selected
			? 'bg-pill-info-bg text-foreground-default'
			: 'text-foreground-light hover:bg-background-surface-100',
	]}
	style:padding-left={`${8 + depth * 16}px`}
	onclick={() => onSelect(call.key)}
>
	{#if call.outcome === 'throw'}
		<ExclamationCircleSvg class="size-3 shrink-0 text-pill-error-fg" />
	{:else if call.outcome === 'return'}
		<CheckSvg class="size-3 shrink-0 text-foreground-lighter" />
	{:else}
		<span class="size-3 shrink-0"></span>
	{/if}
	<span class="truncate font-mono">{call.name}</span>
	{#if honesty}
		<span class="font-mono text-[11px] text-foreground-lighter">{honesty}</span>
	{/if}
	{#if timing}
		<span class="ml-auto shrink-0 font-mono text-[11px] tabular-nums text-foreground-lighter">
			{timing}
		</span>
	{/if}
</button>

{#each items as item (item.node.key)}
	{#if item.type === 'suppressed'}
		<div
			class="flex w-full items-center gap-2 py-1 pr-2 font-mono text-[12.5px] text-foreground-lighter"
			style:padding-left={`${8 + (depth + 1) * 16}px`}
		>
			<span class="truncate">{item.node.name} ×{item.node.suppressedCallCount}</span>
			<span class="ml-auto shrink-0 text-[11px]">{replaySuppressedTimingLabel(item.node)}</span>
		</div>
	{:else}
		<RuntimeReplayCallsNode call={item.node} depth={depth + 1} {selectedKey} {onSelect} />
	{/if}
{/each}
