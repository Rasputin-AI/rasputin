<script lang="ts">
	import type { UnifiedDiffHunk } from '~core/lib/parse-unified-diff';
	import { highlightInvestigationDiff } from '../lib/highlight-investigation-diff';
	import '$lib/shared/syntax-highlight.css';

	interface Props {
		hunks: UnifiedDiffHunk[];
		path: string;
	}

	let { hunks, path }: Props = $props();

	const highlighted = $derived(hunks.map((hunk) => highlightInvestigationDiff(hunk, path)));
</script>

<div class="syntax-highlight overflow-x-auto pb-2 font-mono text-xs leading-5">
	<div class="min-w-max">
		{#each highlighted as hunk}
			{#each hunk.lines as line}
				{@const color =
					line.kind === 'added' ? 'text-pill-success-fg' :
					line.kind === 'deleted' ? 'text-error' : 'text-foreground-lighter'}
				<div
					class={[
						'grid min-h-5 grid-cols-[3.5rem_1.25rem_minmax(0,1fr)] border-l-2 pr-4',
						line.kind === 'added' ? 'border-pill-success-border bg-pill-success-bg/80' :
						line.kind === 'deleted' ? 'border-pill-error-border bg-pill-error-bg/80' : 'border-transparent',
					]}
				>
					<span class={['select-none pr-2 text-right', color]} aria-hidden="true">
						{(line.kind === 'deleted' ? line.old_line : line.new_line) ?? ''}
					</span>
					<span class={['select-none text-center', color]} aria-hidden="true">
						{line.kind === 'added' ? '+' : line.kind === 'deleted' ? '−' : ' '}
					</span>
					<code class="hljs whitespace-pre bg-transparent p-0">{#each line.segments as segment}<span class={segment.className}>{segment.text}</span>{/each}</code>
				</div>
			{/each}
		{/each}
	</div>
</div>
