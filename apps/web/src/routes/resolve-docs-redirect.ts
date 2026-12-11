import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { ROUTES } from '~core/constants';

const docsRoot = ROUTES.web.documentation.root;
const sdksRoot = ROUTES.web.documentation.sdks.root;
const sdkRoutes = ROUTES.web.documentation.sdks;

type SdkPlatform = Exclude<keyof typeof sdkRoutes, 'root' | 'compatibility'>;

const listDocsPaths = (value: unknown): string[] => {
	if (typeof value === 'string') return [value];
	if (typeof value === 'object' && value !== null) {
		return Object.values(value).flatMap(listDocsPaths);
	}

	return [];
};

const knownDocsPaths = new Set(listDocsPaths(ROUTES.web.documentation));

const isSdkPlatform = (value: string): value is SdkPlatform =>
	value !== 'root' && value !== 'compatibility' && value in sdkRoutes;

/** Pages that were replaced, so links and search results to them still land somewhere useful. */
const findReplacementPath = (path: string): string | undefined => {
	if (path === `${sdksRoot}/sveltekit/runtime-recorder/setup`) {
		return sdkRoutes.sveltekit.runtimeRecorder.executions;
	}

	const [platform, ...segments] = path.slice(`${sdksRoot}/`.length).split('/');
	if (isSdkPlatform(platform) && segments.join('/') === 'runtime-recorder/compatibility') {
		return sdkRoutes.compatibility;
	}

	return undefined;
};

export const resolveDocsRedirect = (pathname: string): string | null => {
	const normalized = publicPagePathname(pathname);
	const path = normalized.endsWith('.md') ? normalized.slice(0, -'.md'.length) : normalized;
	if (path !== docsRoot && !path.startsWith(`${docsRoot}/`)) {
		return null;
	}

	if (knownDocsPaths.has(path)) {
		return null;
	}

	const [first, ...segments] = path.slice(`${docsRoot}/`.length).split('/');

	// Browser SDK docs were removed; leftover crawls go to the SDK index.
	if (first === 'sdks' && segments[0] === 'browser') {
		return sdksRoot;
	}

	if (first === 'sdks') {
		const replacement = findReplacementPath(path);
		if (replacement) return replacement;
	}

	if (isSdkPlatform(first)) {
		const prefixed = [docsRoot, 'sdks', first, ...segments].join('/');
		const replacement = findReplacementPath(prefixed);
		if (replacement) return replacement;

		if (knownDocsPaths.has(prefixed)) {
			return prefixed;
		}

		if (segments.length === 1 && segments[0] === 'setup-release-field') {
			return sdkRoutes[first].releaseSetup;
		}

		if (segments.length === 0) {
			return sdkRoutes[first].installation;
		}
	}

	if (path === '/docs/setup-release-field') {
		return sdkRoutes.node.releaseSetup;
	}

	if (path === '/docs/runtime-recorder') {
		return sdkRoutes.node.runtimeRecorder.overview;
	}

	return docsRoot;
};
