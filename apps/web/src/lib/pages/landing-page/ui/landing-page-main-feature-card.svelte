<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		title: string;
		visual: Snippet;
		children: Snippet;
	};

	let { title, visual, children }: Props = $props();
</script>

<article
	class="flex h-full flex-col overflow-hidden rounded-md border border-border-default bg-background-surface-100"
>
	<div class="min-h-0" aria-hidden="true">
		{@render visual()}
	</div>
	<div class="relative px-6 pt-1 pb-6 sm:px-5">
		<h3 class="text-xl leading-tight tracking-[-0.02em]">{title}</h3>
		<p class="mt-2 text-[15px] leading-relaxed text-pretty text-foreground-light">
			{@render children()}
		</p>
	</div>
</article>
