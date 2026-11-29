import {
	RASPUTIN_GITHUB_REPO_URL,
	RASPUTIN_PRODUCT_KEYWORDS,
} from '$lib/shared/site/rasputin-site';
import {
	RASPUTIN_CONTACT_EMAIL,
	RASPUTIN_SUPPORT_EMAIL,
	ROUTES,
	WEB_PAGE_HEAD_BY_PATH,
} from '~core/constants';
import {
	jsonLdIds,
	RASPUTIN_ORG_NAME,
	RASPUTIN_SAME_AS,
	RASPUTIN_SOFTWARE_NAME,
} from './json-ld-ids';

export const buildHomeJsonLd = (origin: string): object[] => {
	const ids = jsonLdIds(origin);
	const landing = WEB_PAGE_HEAD_BY_PATH[ROUTES.web.root];
	if (!landing) throw new Error('Landing page metadata is missing.');

	return [
		{
			'@type': 'Organization',
			'@id': ids.organization,
			name: RASPUTIN_ORG_NAME,
			legalName: RASPUTIN_ORG_NAME,
			url: ids.home,
			email: RASPUTIN_CONTACT_EMAIL,
			logo: { '@type': 'ImageObject', url: ids.logo },
			sameAs: [...RASPUTIN_SAME_AS],
			contactPoint: {
				'@type': 'ContactPoint',
				email: RASPUTIN_SUPPORT_EMAIL,
				contactType: 'customer support',
				url: RASPUTIN_SAME_AS[0],
			},
		},
		{
			'@type': 'SoftwareApplication',
			'@id': ids.software,
			name: RASPUTIN_SOFTWARE_NAME,
			applicationCategory: 'DeveloperApplication',
			url: ids.home,
			description: landing.description,
			keywords: [...RASPUTIN_PRODUCT_KEYWORDS],
			featureList: [
				'function-level metrics',
				'runtime recording',
				'adaptive recording',
				'autonomous debugging',
				'MCP server for coding agents',
			],
			softwareHelp: {
				'@type': 'WebPage',
				name: 'Documentation',
				url: ids.docs,
			},
			codeRepository: RASPUTIN_GITHUB_REPO_URL,
			sameAs: [...RASPUTIN_SAME_AS],
			publisher: { '@id': ids.organization },
		},
		{
			'@type': 'WebSite',
			'@id': ids.website,
			name: RASPUTIN_SOFTWARE_NAME,
			url: ids.home,
			description: landing.description,
			publisher: { '@id': ids.organization },
			about: { '@id': ids.software },
		},
	];
};
