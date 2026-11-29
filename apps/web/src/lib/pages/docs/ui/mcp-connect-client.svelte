<script lang="ts">
	import type { McpClientGuide } from '../lib/mcp-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	interface Props {
		client: McpClientGuide;
	}

	let { client }: Props = $props();
</script>

<section class="mb-12" aria-labelledby={client.id}>
	<h2
		id={client.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{client.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		{client.intro}
	</p>
	{#if client.command}
		<DocsCodeBlock
			code={client.command.code}
			language={client.command.language}
			copyLabel={client.command.copyLabel}
			class="mb-4"
		/>
	{/if}
	{#if client.config}
		{#if client.config.caption}
			<p class="mb-2 max-w-2xl text-sm leading-relaxed text-foreground-light">
				{client.config.caption}
			</p>
		{/if}
		<DocsCodeBlock
			code={client.config.code}
			language={client.config.language}
			copyLabel={client.config.copyLabel}
			class="mb-4"
		/>
	{/if}
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		{client.after}
	</p>
</section>
