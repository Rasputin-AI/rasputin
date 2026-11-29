<script lang="ts">
	import { type Snippet } from 'svelte';
	import { DocumentationLayout } from '$lib/layouts';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<DocumentationLayout>
	{@render children()}
</DocumentationLayout>
