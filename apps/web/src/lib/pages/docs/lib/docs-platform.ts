import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { ROUTES } from '~core/constants';

export type DocsPlatform =
	| 'node'
	| 'bun'
	| 'elysia'
	| 'express'
	| 'fastify'
	| 'hono'
	| 'koa'
	| 'sveltekit';
export type DocsServerPlatform = 'node' | 'elysia' | 'express' | 'fastify' | 'hono' | 'koa';
export type DocsArea = 'home' | 'mcp' | 'sdks' | 'self-host';

export type DocsPageRole =
	| 'welcome'
	| 'sdks'
	| 'installation'
	| 'configureReleases'
	| 'configureBuilds'
	| 'usage'
	| 'runtimeRecorderOverview'
	| 'runtimeRecorderSetup'
	| 'runtimeRecorderExecutions'
	| 'runtimeRecorderConfiguration'
	| 'compatibility'
	| 'mcp'
	| 'selfHost'
	| 'security'
	| 'securityDataHandling'
	| 'securityRedaction'
	| 'securityCompliance';

export const DOCS_PLATFORM_OPTIONS = [
	{
		id: 'node' as const satisfies DocsPlatform,
		label: 'Node.js',
		logoSrc: '/logos/node-logo.svg',
	},
	{
		id: 'bun' as const satisfies DocsPlatform,
		label: 'Bun',
		logoSrc: '/logos/bun-logo.svg',
	},
	{
		id: 'sveltekit' as const satisfies DocsPlatform,
		label: 'SvelteKit',
		logoSrc: '/logos/svelte-logo.png',
	},
	{
		id: 'elysia' as const satisfies DocsPlatform,
		label: 'Elysia',
		logoSrc: '/logos/elysia.svg',
	},
	{
		id: 'express' as const satisfies DocsPlatform,
		label: 'Express',
		logoSrc: '/logos/express-js-logo.svg',
	},
	{
		id: 'fastify' as const satisfies DocsPlatform,
		label: 'Fastify',
		logoSrc: '/logos/fastify-logo.svg',
	},
	{
		id: 'hono' as const satisfies DocsPlatform,
		label: 'Hono',
		logoSrc: '/logos/hono-logo.svg',
	},
	{
		id: 'koa' as const satisfies DocsPlatform,
		label: 'Koa',
		logoSrc: '/logos/koa-logo.svg',
	},
] as const;

export const DOCS_AREA_OPTIONS = [
	{
		id: 'mcp' as const satisfies DocsArea,
		label: 'MCP',
		href: ROUTES.web.documentation.mcp,
	},
	{
		id: 'sdks' as const satisfies DocsArea,
		label: 'SDKs',
		href: ROUTES.web.documentation.sdks.root,
	},
	{
		id: 'self-host' as const satisfies DocsArea,
		label: 'Self-hosting',
		href: ROUTES.web.documentation.selfHost,
	},
] as const;

const DOCS_PLATFORM_PREFIX =
	/^\/docs\/sdks\/(node|bun|elysia|express|fastify|hono|koa|sveltekit)(?:\/|$)/;

const isDocsPlatform = (value: string | undefined): value is DocsPlatform =>
	value === 'node' ||
	value === 'bun' ||
	value === 'elysia' ||
	value === 'express' ||
	value === 'fastify' ||
	value === 'hono' ||
	value === 'koa' ||
	value === 'sveltekit';

export const getDocsPlatformFromPath = (pathname: string): DocsPlatform | undefined => {
	const match = publicPagePathname(pathname).match(DOCS_PLATFORM_PREFIX);
	const id = match?.[1];
	return isDocsPlatform(id) ? id : undefined;
};

export const getDocsAreaFromPath = (pathname: string): DocsArea => {
	const path = publicPagePathname(pathname);

	if (
		path === ROUTES.web.documentation.mcp ||
		path.startsWith(`${ROUTES.web.documentation.mcp}/`)
	) {
		return 'mcp';
	}

	if (
		path === ROUTES.web.documentation.selfHost ||
		path.startsWith(`${ROUTES.web.documentation.selfHost}/`)
	) {
		return 'self-host';
	}

	if (
		path === ROUTES.web.documentation.sdks.root ||
		path.startsWith(`${ROUTES.web.documentation.sdks.root}/`)
	) {
		return 'sdks';
	}

	return 'home';
};

export const toDocsServerPlatform = (platform: DocsPlatform): DocsServerPlatform => {
	if (
		platform === 'elysia' ||
		platform === 'express' ||
		platform === 'fastify' ||
		platform === 'hono' ||
		platform === 'koa'
	) {
		return platform;
	}
	return 'node';
};

export const getDocsServerPlatform = (pathname: string): DocsServerPlatform => {
	return toDocsServerPlatform(getDocsPlatformFromPath(pathname) ?? 'node');
};

/** Docs track for same-platform links (preserves `/docs/sdks/bun` vs `/docs/sdks/node`). */
export const getDocsLinkPlatform = (pathname: string): DocsPlatform => {
	return getDocsPlatformFromPath(pathname) ?? 'node';
};

export const isDocsNavPageVisible = (
	page: { area: DocsArea; platform?: DocsPlatform },
	pathname: string,
	sidebarPlatform: DocsPlatform | undefined,
): boolean => {
	if (page.area !== getDocsAreaFromPath(pathname)) {
		return false;
	}

	if (page.platform === undefined) {
		return true;
	}

	return page.platform === sidebarPlatform;
};

export const getDocsTrackSdkLabel = (platform: DocsPlatform): string => {
	switch (platform) {
		case 'elysia':
			return 'Elysia';
		case 'express':
			return 'Express';
		case 'fastify':
			return 'Fastify';
		case 'hono':
			return 'Hono';
		case 'koa':
			return 'Koa';
		case 'bun':
			return 'Bun';
		case 'sveltekit':
			return 'SvelteKit';
		default:
			return 'Node.js';
	}
};

const securityPathForRole = (platform: DocsPlatform, role: DocsPageRole): string | undefined => {
	const security = ROUTES.web.documentation.sdks[platform].security;

	if (role === 'security') {
		return security.overview;
	}

	if (role === 'securityDataHandling') {
		return security.dataHandling;
	}

	if (role === 'securityRedaction') {
		return security.redaction;
	}

	if (role === 'securityCompliance') {
		return security.compliance;
	}

	return undefined;
};

export const getDocsPath = (platform: DocsPlatform, role: DocsPageRole): string => {
	if (role === 'welcome') {
		return ROUTES.web.documentation.root;
	}

	if (role === 'sdks') {
		return ROUTES.web.documentation.sdks.root;
	}

	if (role === 'mcp') {
		return ROUTES.web.documentation.mcp;
	}

	if (role === 'selfHost') {
		return ROUTES.web.documentation.selfHost;
	}

	if (role === 'compatibility') {
		return ROUTES.web.documentation.sdks.compatibility;
	}

	const securityPath = securityPathForRole(platform, role);
	if (securityPath) {
		return securityPath;
	}

	const docs = ROUTES.web.documentation.sdks[platform];

	if (role === 'configureReleases' || role === 'configureBuilds') {
		return docs.releaseSetup;
	}

	if (role === 'usage') {
		return docs.basicUsage;
	}

	if (role === 'runtimeRecorderOverview') {
		return docs.runtimeRecorder.overview;
	}

	if (role === 'runtimeRecorderExecutions') {
		return docs.runtimeRecorder.executions;
	}

	if (role === 'runtimeRecorderConfiguration') {
		return docs.runtimeRecorder.configuration;
	}

	// SvelteKit adds its Vite plugin during installation, so it has no page of its own for this.
	if (role === 'runtimeRecorderSetup' && platform !== 'sveltekit') {
		return ROUTES.web.documentation.sdks[platform].runtimeRecorder.setup;
	}

	return docs.installation;
};
