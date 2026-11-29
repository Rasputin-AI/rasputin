import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { type PageHead, ROUTES, WEB_APP_PAGE_HEAD, WEB_PAGE_HEAD_BY_PATH } from '~core/constants';

export const getWebPageHead = (pathname: string): PageHead | undefined => {
	const normalized = publicPagePathname(pathname);

	if (
		normalized === ROUTES.web.acceptInvitation ||
		normalized.startsWith(`${ROUTES.web.acceptInvitation}/`)
	) {
		return WEB_APP_PAGE_HEAD.acceptInvitation;
	}

	return WEB_PAGE_HEAD_BY_PATH[normalized];
};
