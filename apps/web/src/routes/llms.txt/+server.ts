import { listPublishedBlogPosts } from '$lib/pages/blog/lib/load-blog-posts.server';
import { buildLlmsTxt } from '$lib/shared/seo/llms-txt';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	new Response(buildLlmsTxt(url.origin, listPublishedBlogPosts()), {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, max-age=300',
		},
	});
