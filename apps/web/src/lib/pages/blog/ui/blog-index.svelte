<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { SearchSvg } from '~ui/lib/assets';
	import { Input, Tabs } from '~ui/lib/components';
	import { blogCategoryHref } from '../lib/blog-category-href';
	import { filterBlogPosts, listBlogCategories } from '../lib/filter-blog-posts';
	import type { BlogPostMeta } from '../lib/parse-blog-post';
	import BlogPageShell from './blog-page-shell.svelte';
	import BlogPostCard from './blog-post-card.svelte';

	interface Props {
		posts: BlogPostMeta[];
	}

	let { posts }: Props = $props();

	let query = $state('');
	let categorySlug = $state(page.url.searchParams.get('category') ?? undefined);

	const categories = $derived(listBlogCategories(posts));

	const selectedCategory = $derived(
		categorySlug && categories.some((category) => category.slug === categorySlug)
			? categorySlug
			: undefined,
	);

	const visiblePosts = $derived(filterBlogPosts(posts, selectedCategory, query));
	const postCountLabel = $derived(`${posts.length} ${posts.length === 1 ? 'post' : 'posts'}`);

	const categoryTabs = $derived([
		{ value: 'all', label: 'All' },
		...categories.map((category) => ({ value: category.slug, label: category.label })),
	]);

	const selectCategory = (value: string) => {
		categorySlug = value === 'all' ? undefined : value;
		replaceState(blogCategoryHref(categorySlug), {});
	};
</script>

<BlogPageShell>
	<div class="mx-auto w-full max-w-6xl px-8 py-20 sm:px-5 sm:py-12">
		<h1 class="mb-12 text-3xl font-medium tracking-tight text-foreground-default sm:mb-8 sm:text-3xl">
			Blog
		</h1>

		{#if posts.length > 0}
			<div
				class="mb-6 flex items-end justify-between gap-8 sm:mb-6 sm:flex-col sm:items-stretch sm:gap-4"
			>
				{#if categories.length > 0}
					<div class="min-w-0">
						<Tabs
							variant="pills"
							ariaLabel="Categories"
							value={selectedCategory ?? 'all'}
							tabs={categoryTabs}
							onChange={selectCategory}
						/>
					</div>
				{/if}

				<div class="w-full max-w-72 sm:max-w-none">
					<p class="mb-2 text-sm text-foreground-lighter text-right">{postCountLabel}</p>
					<Input
						sm
						type="search"
						placeholder="Search posts"
						aria-label="Search posts"
						prefix={SearchSvg}
						bind:value={query}
						maxlength={200}
					/>
				</div>
			</div>
		{/if}

		{#if posts.length === 0}
			<p class="text-foreground-light">No posts yet.</p>
		{:else if visiblePosts.length === 0}
			<p class="border-t border-border-default pt-6 text-foreground-light">No posts match.</p>
		{:else}
			<ul class="m-0 flex list-none flex-col border-t border-border-default p-0">
				{#each visiblePosts as post (post.slug)}
					<BlogPostCard {post} />
				{/each}
			</ul>
		{/if}
	</div>
</BlogPageShell>
