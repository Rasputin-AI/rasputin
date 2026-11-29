import {
	RASPUTIN_GITHUB_ORG_URL,
	RASPUTIN_GITHUB_REPO_URL,
	RASPUTIN_GITHUB_SDK_URL,
} from '$lib/shared/site';
import { ROUTES } from '~core/constants';
import { canonicalPageUrl } from '../canonical-page-url';

export const jsonLdIds = (origin: string) => {
	const home = canonicalPageUrl(origin, ROUTES.web.root);

	return {
		home,
		organization: `${home}#organization`,
		software: `${home}#software`,
		website: `${home}#website`,
		logo: `${origin}/logos/rasputin-logo-transparent-bg-v1.png`,
		ogImage: `${origin}/ogimage/rasputin-og-image.jpg`,
		pricing: canonicalPageUrl(origin, ROUTES.web.pricing),
		docs: canonicalPageUrl(origin, ROUTES.web.documentation.root),
		blog: canonicalPageUrl(origin, ROUTES.web.blog),
	};
};

export const RASPUTIN_ORG_NAME = 'Rasputin AI';
export const RASPUTIN_SOFTWARE_NAME = 'Rasputin';
export const RASPUTIN_SAME_AS = [
	RASPUTIN_GITHUB_ORG_URL,
	RASPUTIN_GITHUB_REPO_URL,
	RASPUTIN_GITHUB_SDK_URL,
] as const;
