<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		eyebrow?: string;
		title: string;
		children?: Snippet;
	};

	let { eyebrow, title, children }: Props = $props();
</script>

<header class="max-w-2xl px-8 sm:px-5">
	{#if eyebrow}
		<p class="mb-4 font-mono text-xs tracking-[0.12em] text-brand-link uppercase">{eyebrow}</p>
	{/if}
	
	<h2 class="text-[36px] leading-[1.15] tracking-[-0.03em] lg:text-[28px] sm:text-2xl">
		{title}
	</h2>
	
	{#if children}
		<p class="mt-6 text-base leading-relaxed text-foreground-lighter sm:text-[15px]">
			{@render children()}
		</p>
	{/if}
</header>
