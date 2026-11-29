<script lang="ts">
	import type { ErrorGroupThrowSiteParts } from '../lib';

	interface Props {
		throwSite: ErrorGroupThrowSiteParts;
	}

	let { throwSite }: Props = $props();
</script>

<dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
	{#if throwSite.directory}
		<dt class="text-xs text-foreground-lighter">Path</dt>
		<dd class="min-w-0 break-all text-sm text-foreground-default">{throwSite.directory}</dd>
	{/if}

	<dt class="text-xs text-foreground-lighter">File</dt>
	<dd class="min-w-0 break-all font-mono text-sm text-foreground-default">{throwSite.file}</dd>

	{#if throwSite.line != null}
		<dt class="text-xs text-foreground-lighter">Line</dt>
		<dd class="text-sm text-foreground-default">{throwSite.line}</dd>
	{/if}

	{#if throwSite.functionName}
		<dt class="text-xs text-foreground-lighter">Function</dt>
		<dd class="min-w-0 break-all font-mono text-sm text-foreground-default">
			{throwSite.functionName}
		</dd>
	{/if}
</dl>
