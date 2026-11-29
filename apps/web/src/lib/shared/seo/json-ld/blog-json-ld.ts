import type { BlogPostMeta } from '$lib/pages/blog/lib/parse-blog-post';
import { type PageHead, ROUTES } from '~core/constants';
import { canonicalPageUrl } from '../canonical-page-url';
import { jsonLdIds, RASPUTIN_ORG_NAME } from './json-ld-ids';

export const buildBlogIndexJsonLd = (origin: string, head: PageHead): object[] => {
	const ids = jsonLdIds(origin);

	return [
		{
			'@type': 'Blog',
			'@id': ids.blog,
			url: ids.blog,
			name: head.title,
			description: head.description,
			publisher: { '@id': ids.organization },
			isPartOf: { '@id': ids.website },
		},
	];
};

export const buildBlogPostingJsonLd = (origin: string, post: BlogPostMeta): object[] => {
	const ids = jsonLdIds(origin);
	const url = canonicalPageUrl(origin, ROUTES.web.blogPost(post.slug));

	return [
		{
			'@type': 'BlogPosting',
			headline: post.title,
			description: post.description,
			datePublished: post.publishedAt,
			...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
			timeRequired: `PT${post.readMinutes}M`,
			articleSection: post.category,
			...(post.tags.length > 0 ? { keywords: post.tags.join(', ') } : {}),
			author: { '@type': 'Person', name: post.author },
			publisher: {
				'@type': 'Organization',
				'@id': ids.organization,
				name: RASPUTIN_ORG_NAME,
				logo: { '@type': 'ImageObject', url: ids.logo },
			},
			image: ids.ogImage,
			url,
			mainEntityOfPage: { '@type': 'WebPage', '@id': url },
			isPartOf: { '@id': ids.blog },
		},
		{
			'@type': 'BreadcrumbList',
			itemListElement: [
				{ '@type': 'ListItem', position: 1, name: 'Home', item: ids.home },
				{ '@type': 'ListItem', position: 2, name: 'Blog', item: ids.blog },
				{ '@type': 'ListItem', position: 3, name: post.title, item: url },
			],
		},
	];
};
