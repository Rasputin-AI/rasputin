import { error } from '@sveltejs/kit';
import { api } from '~api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const { data } = await api.repoScans({ slug: params.slug }).get();

	if (!data) error(404, 'Not found');

	return { scan: data.payload };
};
