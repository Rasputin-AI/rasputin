import type { BlogPostMeta } from './parse-blog-post';

type BlogCategory = {
	slug: string;
	label: string;
};

export const listBlogCategories = (posts: BlogPostMeta[]): BlogCategory[] => {
	const categories: BlogCategory[] = [];
	const seen = new Set<string>();

	for (const post of posts) {
		if (seen.has(post.categorySlug)) continue;
		seen.add(post.categorySlug);
		categories.push({ slug: post.categorySlug, label: post.category });
	}

	return categories.sort((left, right) => left.label.localeCompare(right.label));
};

export const filterBlogPosts = (
	posts: BlogPostMeta[],
	categorySlug: string | undefined,
	query: string,
): BlogPostMeta[] => {
	const needle = query.trim().toLowerCase();

	return posts.filter((post) => {
		if (categorySlug && post.categorySlug !== categorySlug) return false;
		if (!needle) return true;

		return [post.title, post.description, post.author, post.category, ...post.tags].some((value) =>
			value.toLowerCase().includes(needle),
		);
	});
};
