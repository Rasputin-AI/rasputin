import { error } from '@sveltejs/kit';
import { getPublishedBlogPost } from '$lib/pages/blog/lib/load-blog-posts.server';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const post = getPublishedBlogPost(params.slug);

	if (!post) error(404, 'Not found');

	return { post };
};
