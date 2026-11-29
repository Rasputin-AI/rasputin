<script lang="ts">
	import {
		type RuntimeReplayCallNode,
		replayCallHonestyNote,
		replayCallTimingLabel,
	} from '~core/lib/runtime-replay';
	import { replayFrameOutcomeLabel } from '../lib';

	interface Props {
		call: RuntimeReplayCallNode;
		filePath: string | null;
	}

	let { call, filePath }: Props = $props();

	const honesty = $derived(replayCallHonestyNote(call));
	const outcome = $derived(replayFrameOutcomeLabel(call.outcome));
	const timing = $derived(replayCallTimingLabel(call.durationMs, call.outcome));
	const tone = $derived(
		call.outcome === 'throw'
			? 'border-pill-error-border bg-pill-error-bg text-pill-error-fg'
			: call.outcome === 'open'
				? 'border-border-default bg-background-surface-100 text-foreground-lighter'
				: 'border-border-default bg-background-surface-100 text-foreground-lighter',
	);
</script>

<div class="flex items-center gap-3 border-b border-border-default px-4 py-2.5">
	<span class="truncate font-mono text-[13px] text-foreground-default">{call.name}</span>
	{#if honesty}
		<span class="font-mono text-[11px] text-foreground-lighter">{honesty}</span>
	{/if}
	<span class={['rounded-full border px-2 py-0.5 text-[11px]', tone]}>
		{outcome}{#if timing}
			<span> &nbsp;·&nbsp;{timing}</span>
		{/if}
	</span>
	<span class="ml-auto truncate font-mono text-[11px] text-foreground-lighter">
		{filePath ?? 'unknown file'}
	</span>
</div>
