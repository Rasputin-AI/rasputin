<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title?: string;
		description?: string;
		subtitle?: Snippet;
		headerClass?: string;
		class?: string;
		children?: Snippet;
	}

	let {
		title,
		description,
		subtitle,
		headerClass = 'mb-4',
		class: className = '',
		children,
	}: Props = $props();
</script>

<div
	class="w-full max-w-md rounded-xl border border-border-default bg-background-alternative p-8 shadow-none sm:px-6 {className}"
>
	{#if title}
		<header class={['text-center', headerClass].filter(Boolean).join(' ')}>
			<h1 class="text-xl leading-tight font-medium tracking-card text-foreground-default">
				{title}
			</h1>
			{#if subtitle}
				<p class="mt-2 text-sm leading-body text-foreground-light">
					{@render subtitle()}
				</p>
			{:else if description}
				<p class="mt-2 text-sm leading-body text-foreground-light">{description}</p>
			{/if}
		</header>
	{/if}

	{#if children}
		{@render children()}
	{/if}
</div>
