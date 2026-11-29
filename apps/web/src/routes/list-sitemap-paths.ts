import { ROUTES, WEB_PAGE_HEAD_BY_PATH } from '~core/constants';

export const listSitemapPaths = (publishedBlogSlugs: string[]): string[] => {
	const paths = [
		...Object.entries(WEB_PAGE_HEAD_BY_PATH)
			.filter(([, head]) => head.markdown || Boolean(head.jsonLd))
			.map(([path]) => path),
		...publishedBlogSlugs.map((slug) => ROUTES.web.blogPost(slug)),
	];

	return [...new Set(paths)].sort((left, right) => left.localeCompare(right));
};
