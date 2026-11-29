import type { BlogPost } from './blog-post';
import { extractBlogToc } from './extract-blog-toc';
import { type BlogPostMeta, parseBlogPost } from './parse-blog-post';
import { renderBlogMarkdown } from './render-blog-markdown';

const files = import.meta.glob<string>('../posts/*.md', {
	eager: true,
	query: '?raw',
	import: 'default',
});

const slugFromPath = (path: string): string => {
	const fileName = path.replaceAll('\\', '/').split('/').pop() ?? path;
	return fileName.replace(/\.md$/, '');
};

const toMeta = ({
	slug,
	title,
	description,
	author,
	category,
	categorySlug,
	tags,
	publishedAt,
	publishedOn,
	updatedAt,
	readMinutes,
}: BlogPostMeta): BlogPostMeta => ({
	slug,
	title,
	description,
	author,
	category,
	categorySlug,
	tags,
	publishedAt,
	publishedOn,
	...(updatedAt ? { updatedAt } : {}),
	readMinutes,
});

const publishedPosts: BlogPost[] = Object.entries(files)
	.flatMap(([path, raw]) => {
		const parsed = parseBlogPost(slugFromPath(path), raw);
		if (parsed.draft) return [];

		return [
			{
				...toMeta(parsed),
				html: renderBlogMarkdown(parsed.body),
				toc: extractBlogToc(parsed.body),
			},
		];
	})
	.sort((left, right) => {
		if (left.publishedAt !== right.publishedAt) {
			return left.publishedAt < right.publishedAt ? 1 : -1;
		}

		return left.slug.localeCompare(right.slug);
	});

export const listPublishedBlogPosts = (): BlogPostMeta[] => publishedPosts.map(toMeta);

export const getPublishedBlogPost = (slug: string): BlogPost | undefined => {
	return publishedPosts.find((post) => post.slug === slug);
};
