import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { ROUTES } from '~core/constants';
import { type DocsPlatform, getDocsPlatformFromPath } from './docs-platform';

// The Compatibility page is shared by every SDK, so its sidebar keeps the one you came from.
// Only ever written in the browser, so server renders never share it between visitors.
let lastPlatform = $state<DocsPlatform>('node');

export const rememberDocsPlatform = (platform: DocsPlatform) => {
	lastPlatform = platform;
};

export const getDocsSidebarPlatform = (pathname: string): DocsPlatform | undefined => {
	if (publicPagePathname(pathname) === ROUTES.web.documentation.sdks.compatibility) {
		return lastPlatform;
	}

	return getDocsPlatformFromPath(pathname);
};
