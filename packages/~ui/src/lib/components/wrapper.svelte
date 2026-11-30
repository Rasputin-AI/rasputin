<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		class?: string;
		padding?: string;
		centered?: boolean;
		/** Centers content with a max width and horizontal-only padding. */
		contained?: boolean;
		/** Fills the viewport height and width. */
		fullscreen?: boolean;
		/** Skip default padding so the page can fill the main area. */
		flush?: boolean;
		children: Snippet;
	}

	let {
		class: className = '',
		padding = 'p-6 sm:p-2',
		centered = false,
		contained = false,
		fullscreen = false,
		flush = false,
		children,
	}: Props = $props();

	const paddingClass = $derived(flush ? '' : contained ? 'px-4 sm:px-2' : padding);
	const containedInnerClass = $derived(
		contained ? 'mx-auto flex w-full min-w-0 max-w-[1200px] flex-col' : '',
	);
	const overflowClass = $derived(
		/\boverflow-/.test(className) ? '' : contained ? 'overflow-y-auto' : 'overflow-hidden',
	);
	const layoutClass = $derived(
		fullscreen ? 'h-svh min-h-svh w-full' : 'h-full min-h-0 w-full min-w-0 flex-1',
	);
	const shellClass = $derived(
		`flex flex-col ${layoutClass} ${overflowClass} ${centered ? 'items-center justify-center' : ''} ${className}`,
	);
</script>

{#if contained}
	<div class={shellClass}>
		<div class="{containedInnerClass} {paddingClass}">
			{@render children()}
		</div>
	</div>
{:else}
	<div class="{shellClass} {paddingClass}">
		{@render children()}
	</div>
{/if}
