<script lang="ts">
	import { page } from '$app/state';
	import DocumentationToc from '$lib/layouts/documentation-layout/documentation-toc.svelte';
	import {
		scrollDocumentationToTop,
		scrollToDocumentationHeadingWhenReady,
	} from '$lib/layouts/documentation-layout/scroll-to-documentation-heading';
	import CopyPageButton from '$lib/shared/copy-page/copy-page-button.svelte';
	import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
	import { getDocsPage } from '../lib/docs-page-catalog';

	let contentRoot = $state<HTMLElement>();
	let previousPathname = $state<string | undefined>(undefined);

	const docsPathname = $derived(publicPagePathname(page.url.pathname));
	const currentPage = $derived(getDocsPage(docsPathname));
	const hasToc = $derived((currentPage?.toc.length ?? 0) > 0);

	$effect(() => {
		if (previousPathname !== undefined && previousPathname !== docsPathname) {
			scrollDocumentationToTop();
		}

		previousPathname = docsPathname;
	});

	$effect(() => {
		page.url.pathname;
		const hash = decodeURIComponent(page.url.hash.replace(/^#/, ''));

		if (!contentRoot || !hash) {
			return;
		}

		return scrollToDocumentationHeadingWhenReady(contentRoot, hash);
	});
</script>

<div
	class={hasToc
		? 'mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_15rem] gap-10 px-6 pb-12 sm:px-4 sm:pb-6 xl:grid-cols-1'
		: 'flex min-h-0 flex-1 flex-col'}
>
	<article
		bind:this={contentRoot}
		data-docs-content
		class={hasToc ? 'min-w-0 pt-14 sm:pt-8' : 'min-h-0 min-w-0 flex-1'}
	>
		{#if currentPage}
			{@const Page = currentPage.component}
			<Page />
		{/if}
	</article>

	{#if hasToc}
		<div class="sticky top-14 self-start xl:hidden" data-no-markdown>
			<DocumentationToc {contentRoot} />
			<CopyPageButton />
		</div>
	{/if}
</div>
