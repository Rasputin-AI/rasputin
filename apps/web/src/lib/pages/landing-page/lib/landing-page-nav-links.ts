import { ROUTES } from '~core/constants';

export const LANDING_PAGE_NAV_LINKS = [
	{ href: ROUTES.web.documentation.root, label: 'Docs' },
	{ href: ROUTES.web.pricing, label: 'Pricing' },
	{ href: ROUTES.web.blog, label: 'Blog' },
];

export const LANDING_GET_STARTED_HREF = `${ROUTES.web.auth}?mode=sign-up`;
