import { redirect } from '@sveltejs/kit';
import { hasSignedOAuthQuery } from '$lib/shared/auth/has-signed-oauth-query';
import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { api } from '~api';
import { ROUTES } from '~core/constants';
import env from '~env';
import type { LayoutServerLoad } from './$types';
import { resolveWebLayoutRedirect } from './resolve-web-layout-redirect';

const docsPaths = (value: unknown): string[] => {
	if (typeof value === 'string') return [value];
	if (typeof value === 'object' && value !== null) {
		return Object.values(value).flatMap(docsPaths);
	}

	return [];
};

export const load: LayoutServerLoad = async ({ request, url }) => {
	const docsRoot = ROUTES.web.documentation.root;

	if (url.pathname === '/request-access') {
		redirect(301, `${ROUTES.web.auth}?mode=sign-up`);
	}

	const knownDocsPaths = docsPaths(ROUTES.web.documentation);
	const pagePath = publicPagePathname(url.pathname);

	if (
		(pagePath === docsRoot || pagePath.startsWith(`${docsRoot}/`)) &&
		!knownDocsPaths.includes(pagePath)
	) {
		redirect(302, docsRoot);
	}

	const { data } = await api.users.me.get({
		headers: { cookie: request.headers.get('cookie') ?? '' },
	});

	const currentUser = data?.payload;

	const redirectTo = resolveWebLayoutRedirect(
		pagePath,
		currentUser,
		url.search,
		env.deploymentMode,
	);

	if (redirectTo) {
		redirect(302, hasSignedOAuthQuery(url.search) ? `${redirectTo}${url.search}` : redirectTo);
	}

	return { user: currentUser, deploymentMode: env.deploymentMode };
};
