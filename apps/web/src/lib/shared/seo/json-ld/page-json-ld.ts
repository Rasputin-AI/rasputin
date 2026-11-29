import type { BlogPostMeta } from '$lib/pages/blog/lib/parse-blog-post';
import { lookupStaticPage } from '../lookup-static-page';
import { publicPagePathname } from '../markdown-alias-path';
import { buildBlogIndexJsonLd, buildBlogPostingJsonLd } from './blog-json-ld';
import { buildDocsIndexJsonLd, buildTechArticleJsonLd } from './docs-json-ld';
import { buildHomeJsonLd } from './home-json-ld';
import { buildPricingJsonLd } from './pricing-json-ld';
import { serializeJsonLdScript } from './serialize-json-ld';

const buildPageJsonLdGraph = (
	pathname: string,
	origin: string,
	post?: BlogPostMeta,
): object[] | null => {
	if (post) return buildBlogPostingJsonLd(origin, post);

	const page = lookupStaticPage(publicPagePathname(pathname));
	if (!page) return null;

	switch (page.head.jsonLd) {
		case 'home':
			return buildHomeJsonLd(origin);
		case 'pricing':
			return buildPricingJsonLd(origin, page.head);
		case 'docsIndex':
			return buildDocsIndexJsonLd(origin, page.path, page.head);
		case 'techArticle':
			return buildTechArticleJsonLd(origin, page.path, page.head);
		case 'blogIndex':
			return buildBlogIndexJsonLd(origin, page.head);
		default:
			return null;
	}
};

export const serializePageJsonLdScript = (
	pathname: string,
	origin: string,
	post?: BlogPostMeta,
): string | null => {
	const graph = buildPageJsonLdGraph(pathname, origin, post);
	if (!graph) return null;

	return serializeJsonLdScript({
		'@context': 'https://schema.org',
		'@graph': graph,
	});
};
