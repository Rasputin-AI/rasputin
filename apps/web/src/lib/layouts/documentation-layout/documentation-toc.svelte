<script lang="ts">
	import { page } from '$app/state';
	import { getDocumentationToc } from '$lib/pages/docs/lib/docs-page-catalog';
	import OnThisPage from '$lib/shared/on-this-page/on-this-page.svelte';

	interface Props {
		contentRoot?: HTMLElement;
	}

	let { contentRoot }: Props = $props();

	const items = $derived(getDocumentationToc(page.url.pathname));
</script>

<OnThisPage {items} {contentRoot} scrollRootSelector="[data-documentation-scroll-root]" />
