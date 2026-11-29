<script lang="ts">
	import type { Snippet } from 'svelte';
	import { XSvg } from '../../../assets';

	let {
		title,
		titleId,
		side,
		onClose,
		bodyClass,
		children,
		footer,
	}: {
		title?: string;
		titleId: string;
		side: 'left' | 'right';
		onClose: () => void;
		bodyClass: string;
		children: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<header class={[
	'flex shrink-0 items-center gap-3 border-b border-border-default px-5 py-4',
	title && side === 'left' && 'flex-row-reverse',
]}>
	{#if title}
		<h2 id={titleId} class="min-w-0 flex-1 text-base leading-tight font-medium">{title}</h2>
	{/if}
	<button
		type="button"
		class={[
			'-m-4 flex shrink-0 cursor-pointer items-center justify-center p-4 text-foreground-light transition-colors hover:text-foreground-default',
			!title && side === 'right' && 'ml-auto',
		]}
		aria-label="Close"
		onclick={onClose}
	>
		<XSvg class="size-4" />
	</button>
</header>

<div class="flex min-h-0 flex-1 flex-col overflow-hidden">
	<div class={['flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto', bodyClass]}>
		{@render children()}
	</div>
	{#if footer}
		<footer class="shrink-0 border-t border-border-default px-5 py-4">
			{@render footer()}
		</footer>
	{/if}
</div>
