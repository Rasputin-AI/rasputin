<script lang="ts">
	import type { RuntimeReplayCallNode } from '~core/lib/runtime-replay';
	import { formatReplaySourceEmptyState } from '../lib';
	import { highlightReplaySourceHtml } from '../lib/highlight-runtime-replay-source';
	import '$lib/shared/syntax-highlight.css';
	import RuntimeReplaySourceEmpty from './runtime-replay-source-empty.svelte';
	import RuntimeReplaySourceHeader from './runtime-replay-source-header.svelte';
	import RuntimeReplaySourceLine from './runtime-replay-source-line.svelte';

	interface Props {
		call: RuntimeReplayCallNode | null;
		activePath: string | null;
		lines: string[] | null;
		loading: boolean;
		reason: string | null;
		selectedLine: number | null;
		throwLine: number | null;
		markedLines: number[];
		followSelectedLine: boolean;
		onSelectLine: (line: number) => void;
	}

	let {
		call,
		activePath,
		lines,
		loading,
		reason,
		selectedLine,
		throwLine,
		markedLines,
		followSelectedLine,
		onSelectLine,
	}: Props = $props();

	const htmlLines = $derived(
		activePath && lines ? highlightReplaySourceHtml(activePath, lines) : [],
	);
	const emptyState = $derived(formatReplaySourceEmptyState({ activePath, lines, loading, reason }));
	const marked = $derived(new Set(markedLines));

	const scrollSelectedLine = (element: HTMLElement) => {
		requestAnimationFrame(() => {
			const scroller = element.closest('[data-replay-source]');
			if (!(scroller instanceof HTMLElement)) return;
			const offset =
				element.getBoundingClientRect().top -
				scroller.getBoundingClientRect().top +
				scroller.scrollTop -
				scroller.clientHeight / 3;
			scroller.scrollTo({ top: Math.max(0, offset) });
		});
	};
</script>

<div class="flex h-full min-h-0 min-w-0 flex-col bg-background-alternative">
	{#if call}
		<RuntimeReplaySourceHeader {call} filePath={activePath} />
	{/if}
	<div
		class="syntax-highlight min-h-0 flex-1 overflow-auto py-2 font-mono text-[13px]"
		data-replay-source
		aria-busy={loading}
	>
		{#key activePath}
			{#if activePath && lines && lines.length > 0}
				{#each lines as line, index (index + 1)}
					<RuntimeReplaySourceLine
						lineNo={index + 1}
						html={htmlLines[index] ?? line}
						selected={index + 1 === selectedLine}
						isThrow={index + 1 === throwLine}
						marked={marked.has(index + 1)}
						{onSelectLine}
						scrollSelected={followSelectedLine ? scrollSelectedLine : null}
					/>
				{/each}
			{:else if emptyState}
				<RuntimeReplaySourceEmpty empty={emptyState} />
			{/if}
		{/key}
	</div>
</div>
