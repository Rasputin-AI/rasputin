<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DocumentationSection } from '../lib/documentation-page-toc';

	interface Props {
		section: DocumentationSection;
		children: Snippet;
	}

	let { section, children }: Props = $props();
</script>

<section class="mb-12" aria-labelledby={section.id}>
	<h2
		id={section.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{section.label}
	</h2>
	{@render children()}
</section>
