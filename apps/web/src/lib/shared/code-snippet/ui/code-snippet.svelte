<script lang="ts">
	import type { CodeSnippet } from '~core/data-types';
	import { highlightCodeSnippet } from '../lib/highlight-code-snippet';
	import '../../syntax-highlight.css';

	let {
		snippet,
		loading,
		tone = 'brand',
		targetLabel,
	}: {
		snippet: CodeSnippet | null;
		loading: boolean;
		tone?: 'brand' | 'error';
		targetLabel?: string;
	} = $props();

	const lines = $derived(snippet ? highlightCodeSnippet(snippet) : []);
</script>

{#if loading || snippet}
	<div class="syntax-highlight min-h-36 overflow-x-auto rounded-md border border-border-default bg-background-alternative py-2 font-mono text-xs" aria-busy={loading}>
		{#each lines as line (line.lineNo)}
			<div class={['flex gap-3 border-l-2 px-3 py-0.5', !line.isTarget ? 'border-transparent' : tone === 'error' ? 'border-pill-error-fg bg-pill-error-bg' : 'border-brand-link bg-background-surface-100']}>
				<span class={['w-8 shrink-0 select-none text-right', !line.isTarget ? 'text-foreground-lighter' : tone === 'error' ? 'font-medium text-pill-error-fg' : 'font-medium text-brand-link']} aria-hidden="true">{line.lineNo}</span>
				<code class="hljs min-w-0 flex-1 whitespace-pre bg-transparent p-0">
					<!-- Escaped and highlighted by highlight.js using the file extension. -->
					{@html line.html || ' '}
				</code>
				{#if line.isTarget && targetLabel}
					<span class="shrink-0 select-none font-medium text-pill-error-fg" aria-label={targetLabel}>←</span>
				{/if}
			</div>
		{/each}
	</div>
{/if}
