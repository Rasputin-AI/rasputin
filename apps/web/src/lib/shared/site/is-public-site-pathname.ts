import { normalizePathname } from '$lib/shared/seo';
import { ROUTES } from '~core/constants';

const isUnder = (pathname: string, root: string) => {
	return pathname === root || pathname.startsWith(`${root}/`);
};

export const isPublicSitePathname = (pathname: string): boolean => {
	const normalized = normalizePathname(pathname);
	const path = normalized.endsWith('.md') ? normalized.slice(0, -'.md'.length) : normalized;

	return (
		path === ROUTES.web.pricing ||
		path === ROUTES.web.privacyPolicy ||
		path === ROUTES.web.termsOfService ||
		isUnder(path, ROUTES.web.blog) ||
		isUnder(path, ROUTES.web.documentation.root) ||
		isUnder(path, '/scan') ||
		path === '/sitemap.xml' ||
		path === '/llms.txt'
	);
};
