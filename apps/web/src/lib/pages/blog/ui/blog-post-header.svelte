<script lang="ts">
	import { blogCategoryHref } from '../lib/blog-category-href';
	import type { BlogPostMeta } from '../lib/parse-blog-post';
	import BlogTagList from './blog-tag-list.svelte';

	interface Props {
		post: BlogPostMeta;
	}

	let { post }: Props = $props();
</script>

<p class="mb-10 text-sm text-foreground-lighter">
	<a
		href={blogCategoryHref()}
		class="text-foreground-lighter transition-colors hover:text-foreground-default"
	>
		Blog
	</a>
	<span aria-hidden="true"> / </span>
	<a
		href={blogCategoryHref(post.categorySlug)}
		class="text-foreground-lighter transition-colors hover:text-foreground-default"
	>
		{post.category}
	</a>
</p>

<h1
	class="text-4xl font-medium tracking-tight text-balance text-foreground-default sm:text-2xl"
>
	{post.title}
</h1>

<p class="mt-4 max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
	{post.description}
</p>

<p class="mt-6 text-sm text-foreground-lighter">
	{post.author}
	<span aria-hidden="true"> · </span>
	<time datetime={post.publishedAt}>{post.publishedOn}</time>
	<span aria-hidden="true"> · </span>
	{post.readMinutes} min read
</p>

{#if post.tags.length > 0}
	<BlogTagList tags={post.tags} class="mt-5 hidden xl:flex" />
{/if}
