import { listPublishedBlogPosts } from '$lib/pages/blog/lib/load-blog-posts.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	return { posts: listPublishedBlogPosts() };
};
