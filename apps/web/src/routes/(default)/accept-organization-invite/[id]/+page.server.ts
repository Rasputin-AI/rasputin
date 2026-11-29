import { redirect } from '@sveltejs/kit';
import { api } from '~api';
import { ROUTES } from '~core/constants';
import type { InviteScenario } from '~core/data-types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, request, parent }) => {
	const { user } = await parent();
	const { data, error } = await api.users.invitations.get({
		query: { id: params.id },
		headers: {
			cookie: request.headers.get('cookie') ?? '',
		},
	});

	if (error) {
		return { scenario: { type: 'invalid' } satisfies InviteScenario };
	}

	const { scenario } = data.payload;

	if (scenario.type === 'already_member') {
		redirect(302, user?.emailVerified ? ROUTES.web.dashboard.root : ROUTES.web.verifyEmail);
	}

	return { scenario };
};
