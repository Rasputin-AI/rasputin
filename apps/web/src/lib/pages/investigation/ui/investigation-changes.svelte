<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { ChevronRightSvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Drawer } from '~ui/lib/components';
	import type { InvestigationChanges } from '../lib/investigation-changes.svelte';
	import InvestigationDiff from './investigation-diff.svelte';

	let {
		open,
		changes,
		working,
		onClose,
	}: {
		open: boolean;
		changes: InvestigationChanges;
		working: boolean;
		onClose: () => void;
	} = $props();

	const narrow = new MediaQuery('(width < 64rem)');
	const files = $derived(changes.files);
</script>

<Drawer
	{open}
	resizable
	{onClose}
	inline={!narrow.current}
	title={'Changes · ' + files.length + (files.length === 1 ? ' file' : ' files')}
	widthClass="w-[min(48vw,48rem)] lg:w-full"
	maxWidth={800}
	bodyClass=""
>
	<div>
		{#if changes.state.error}
			<div class="space-y-2 px-5 py-4">
				<p class="text-xs text-error" role="alert">{changes.state.error}</p>
				<button
					type="button"
					class="cursor-pointer text-xs text-foreground-light underline"
					onclick={() => changes.refresh()}
				>
				Try again
				</button>
			</div>
		{:else if working || changes.state.loading}
			<p class="flex items-center gap-2 px-5 py-3 text-xs text-foreground-lighter" role="status">
				{#if changes.state.loading}
					<LoadingSpinnerSvg class="size-3.5" />
				{/if}
				{working ? 'Changes update when this turn finishes.' : 'Updating changes…'}
			</p>
		{/if}

		{#each files as file (file.path)}
			<details open class="group border-b border-border-default">
				<summary
					class="sticky top-0 z-10 flex cursor-pointer list-none items-center gap-2 bg-background-default px-4 py-3 text-xs [&::-webkit-details-marker]:hidden"
				>
					<ChevronRightSvg class="size-3 shrink-0 text-foreground-lighter transition-transform group-open:rotate-90" />
					<span class="min-w-0 flex-1 truncate font-mono text-foreground-light" title={file.path}>{file.path}</span>
					{#if file.status !== 'modified'}
						<span class="text-foreground-lighter">{file.status}</span>
					{/if}
					{#if !file.binary}
						<span class="text-pill-success-fg">+{file.additions.toLocaleString()}</span>
						<span class="text-error">−{file.deletions.toLocaleString()}</span>
					{/if}
				</summary>

				{#if file.binary}
					<p class="px-5 py-4 text-xs text-foreground-lighter">Binary file changed. A text preview is unavailable.</p>
				{:else if file.hunks.length === 0}
					<pre class="overflow-x-auto px-5 py-3 font-mono text-xs leading-5 text-foreground-light"><code>{file.patch.trim()}</code></pre>
				{:else}
					<InvestigationDiff hunks={file.hunks} path={file.path} />
				{/if}
			</details>
		{:else}
			{#if !changes.state.loading && !changes.state.error}
				<p class="px-5 py-4 text-sm text-foreground-lighter">No code changes.</p>
			{/if}
		{/each}
	</div>
</Drawer>
