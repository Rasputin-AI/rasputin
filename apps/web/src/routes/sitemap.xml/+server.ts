import { listPublishedBlogPosts } from '$lib/pages/blog/lib/load-blog-posts.server';
import { ROUTES } from '~core/constants';
import { listSitemapPaths } from '../list-sitemap-paths';
import type { RequestHandler } from './$types';

const escapeXml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

export const GET: RequestHandler = ({ url }) => {
	const posts = listPublishedBlogPosts();

	const lastmodByPath = new Map(
		posts.map((post) => [ROUTES.web.blogPost(post.slug), post.updatedAt ?? post.publishedAt]),
	);

	const body = [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...listSitemapPaths(posts.map((post) => post.slug)).flatMap((path) => {
			const loc = `${url.origin}${path}`;
			const lastmod = lastmodByPath.get(path);
			return lastmod
				? [
						'  <url>',
						`    <loc>${escapeXml(loc)}</loc>`,
						`    <lastmod>${escapeXml(lastmod)}</lastmod>`,
						'  </url>',
					]
				: ['  <url>', `    <loc>${escapeXml(loc)}</loc>`, '  </url>'];
		}),
		'</urlset>',
		'',
	].join('\n');

	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' },
	});
};
