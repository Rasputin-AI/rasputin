<script lang="ts">
	import { highlightCode, highlightCodeFromPath } from '$lib/shared/highlight-code';
	import { parseInvestigationDiff } from '../lib/parse-investigation-diff';
	import InvestigationDiff from './investigation-diff.svelte';
	import '$lib/shared/syntax-highlight.css';

	interface Props {
		text: string;
		diff?: boolean;
		path?: string;
		language?: string;
	}

	let { text, diff = false, path = '', language = 'plaintext' }: Props = $props();

	const limit = 30_000;
	const visible = $derived(text.slice(0, limit));
	const files = $derived(diff ? parseInvestigationDiff(visible, path) : []);
	const highlighted = $derived(
		diff ? '' : path ? highlightCodeFromPath(visible, path) : highlightCode(visible, language),
	);
</script>

<div class="syntax-highlight overflow-hidden rounded-md border border-border-default bg-background-alternative">
	{#if diff}
		<div class="max-h-80 overflow-y-auto py-2">
			{#each files as file}
				{#if files.length > 1}
					<p class="px-3 py-2 font-mono text-xs text-foreground-light">{file.path}</p>
				{/if}
				{#if file.binary}
					<p class="px-3 py-2 text-xs text-foreground-lighter">Binary file changed. A text preview is unavailable.</p>
				{:else if file.hunks.length}
					<InvestigationDiff hunks={file.hunks} path={file.path} />
				{:else}
					<pre class="overflow-x-auto px-3 py-2 font-mono text-xs leading-5 text-foreground-light"><code>{file.patch.trim()}</code></pre>
				{/if}
			{/each}
		</div>
	{:else}
		<!-- highlight.js escapes source text before adding its own highlighting markup. -->
		<pre class="max-h-80 overflow-auto p-3 font-mono text-xs leading-5"><code class="hljs">{@html highlighted}</code></pre>
	{/if}
</div>

{#if text.length > limit}
	<p class="mt-2 text-xs text-foreground-lighter">Showing the first 30,000 characters.</p>
{/if}
