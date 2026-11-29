import { redirect } from '@sveltejs/kit';
import { api } from '~api';
import { ROUTES } from '~core/constants';
import type { McpConsentContext } from '~core/data-types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent, request, url }) => {
	const { user } = await parent();

	if (!user) {
		redirect(302, `${ROUTES.web.auth}${url.search}`);
	}

	const { data, error } = await api.mcpConsent.context.post(
		{ oauth_query: url.searchParams.toString() },
		{ headers: { cookie: request.headers.get('cookie') ?? '' } },
	);

	if (error) {
		return { context: { type: 'invalid' } satisfies McpConsentContext };
	}

	return { context: data.payload };
};
