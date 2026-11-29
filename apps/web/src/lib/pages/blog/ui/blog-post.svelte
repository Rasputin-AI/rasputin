<script lang="ts">
	import { page } from '$app/state';
	import { scrollToDocumentationHeadingWhenReady } from '$lib/layouts/documentation-layout/scroll-to-documentation-heading';
	import CopyPageButton from '$lib/shared/copy-page/copy-page-button.svelte';
	import OnThisPage from '$lib/shared/on-this-page/on-this-page.svelte';
	import { canonicalPageUrl } from '$lib/shared/seo/canonical-page-url';
	import { Head } from '~ui/lib/components';
	import type { BlogPost } from '../lib/blog-post';
	import BlogPageShell from './blog-page-shell.svelte';
	import BlogPostHeader from './blog-post-header.svelte';
	import BlogPostMarkdown from './blog-post-markdown.svelte';
	import BlogTagList from './blog-tag-list.svelte';
	import '$lib/shared/syntax-highlight.css';

	interface Props {
		post: BlogPost;
	}

	let { post }: Props = $props();

	let contentRoot = $state<HTMLElement>();

	const hasToc = $derived(post.toc.length > 0);

	$effect(() => {
		page.url.pathname;
		const hash = decodeURIComponent(page.url.hash.replace(/^#/, ''));
		if (!contentRoot || !hash) return;

		return scrollToDocumentationHeadingWhenReady(contentRoot, hash);
	});
</script>

<Head
	title={post.title}
	description={post.description}
	type="article"
	publishedTime={post.publishedAt}
	modifiedTime={post.updatedAt}
	author={post.author}
	canonical={canonicalPageUrl(page.url.origin, page.url.pathname)}
/>

<BlogPageShell>
	<div
		class="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_15rem] gap-16 px-8 py-16 sm:px-5 sm:py-10 xl:grid-cols-1"
	>
		<article bind:this={contentRoot} class="min-w-0">
			<header class="mb-12 border-b border-border-default pb-10">
				<BlogPostHeader {post} />
			</header>
			<BlogPostMarkdown html={post.html} />
		</article>

		<div class="sticky top-10 self-start xl:hidden">
			{#if post.tags.length > 0}
				<BlogTagList tags={post.tags} class="mb-8" />
			{/if}
			{#if hasToc}
				<OnThisPage
					items={post.toc}
					{contentRoot}
					scrollRootSelector="[data-blog-scroll-root]"
				/>
			{/if}
			<CopyPageButton />
		</div>
	</div>
</BlogPageShell>
