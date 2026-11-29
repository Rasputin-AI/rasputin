<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { scrollToDocumentationHeadingWhenReady } from '$lib/layouts/documentation-layout/scroll-to-documentation-heading';
	import CopyPageButton from '$lib/shared/copy-page/copy-page-button.svelte';
	import OnThisPage from '$lib/shared/on-this-page/on-this-page.svelte';
	import type { OnThisPageItem } from '$lib/shared/on-this-page/on-this-page-item';
	import type { PolicyDate } from '../lib/legal-policy';
	import LegalPageHeader from './legal-page-header.svelte';
	import LegalPageShell from './legal-page-shell.svelte';

	interface Props {
		title: string;
		description: string;
		createdOn: PolicyDate;
		updatedOn: PolicyDate;
		toc: OnThisPageItem[];
		copyPage?: boolean;
		children: Snippet;
	}

	let {
		title,
		description,
		createdOn,
		updatedOn,
		toc,
		copyPage = false,
		children,
	}: Props = $props();

	let contentRoot = $state<HTMLElement>();

	$effect(() => {
		page.url.pathname;
		const hash = decodeURIComponent(page.url.hash.replace(/^#/, ''));
		if (!contentRoot || !hash) return;

		return scrollToDocumentationHeadingWhenReady(contentRoot, hash);
	});
</script>

<LegalPageShell>
	<div
		class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_15rem] gap-16 px-8 py-16 sm:px-5 sm:py-10 xl:grid-cols-1"
	>
		<article bind:this={contentRoot} class="min-w-0">
			<LegalPageHeader {title} {description} {createdOn} {updatedOn} />
			{@render children()}
		</article>

		<div class="sticky top-10 self-start xl:hidden" data-no-markdown>
			<OnThisPage items={toc} {contentRoot} scrollRootSelector="[data-legal-scroll-root]" />
			{#if copyPage}
				<CopyPageButton />
			{/if}
		</div>
	</div>
</LegalPageShell>
