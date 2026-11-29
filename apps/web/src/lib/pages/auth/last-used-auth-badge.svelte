<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		show: boolean;
		class?: string;
		inline?: boolean;
		children?: Snippet;
	}

	let { show, class: className = '', inline = false, children }: Props = $props();

	const pillClass =
		'inline-flex items-center rounded-sm border border-pill-info-border bg-pill-info-bg px-2 py-0.5 text-[11px] font-medium leading-none text-pill-info-fg';
</script>

{#if inline}
	{#if show}
		<span class={pillClass}>Last used</span>
	{/if}
{:else}
	<div class={['relative', className]}>
		{#if children}
			{@render children()}
		{/if}
		{#if show}
			<span class={['pointer-events-none absolute -top-2.5 right-3 z-10', pillClass].join(' ')}>
				Last used
			</span>
		{/if}
	</div>
{/if}
