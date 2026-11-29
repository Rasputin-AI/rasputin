export type DeploymentMode = 'cloud' | 'self-hosted';

export type DeploymentOrigins = {
	web: string;
	api: string;
	cookieDomain: string | undefined;
};

type Deployment = {
	mode: DeploymentMode;
	origins: DeploymentOrigins;
};

const ORIGIN_SHAPE = 'an absolute http or https origin with no path, query, or fragment';

const COOKIE_LAYOUT =
	'WEB_ORIGIN and API_ORIGIN must use the same hostname, or one must be a subdomain of the other, so sign-in cookies work. Use https://rasputin.example.com and https://api.rasputin.example.com.';

const cloudProdOrigins = (): DeploymentOrigins => ({
	web: 'https://rasputinai.dev',
	api: 'https://api.rasputinai.dev',
	cookieDomain: 'rasputinai.dev',
});

const cloudDevOrigins = (): DeploymentOrigins => ({
	web: 'http://localhost:5173',
	api: 'http://localhost:3000',
	cookieDomain: undefined,
});

const trimmed = (value: string | undefined): string | undefined => {
	const next = value?.trim();
	return next ? next : undefined;
};

const environmentFrom = (source: NodeJS.Dict<string>): 'dev' | 'prod' => {
	return source.ENVIRONMENT === 'prod' ? 'prod' : 'dev';
};

const parseDeploymentMode = (value: string | undefined): DeploymentMode => {
	if (!value) return 'cloud';
	if (value === 'cloud' || value === 'self-hosted') return value;
	throw new Error('DEPLOYMENT_MODE must be "cloud" or "self-hosted"');
};

const parseOrigin = (name: string, value: string): string => {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		throw new Error(`${name} must be ${ORIGIN_SHAPE}`);
	}

	if (url.protocol !== 'http:' && url.protocol !== 'https:') {
		throw new Error(`${name} must be ${ORIGIN_SHAPE}`);
	}

	if (url.username || url.password) {
		throw new Error(`${name} must be ${ORIGIN_SHAPE}`);
	}

	if (url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) {
		throw new Error(`${name} must be ${ORIGIN_SHAPE}`);
	}

	return url.origin;
};

const requireOrigin = (name: string, value: string | undefined): string => {
	if (!value) {
		throw new Error(`${name} is required when DEPLOYMENT_MODE=self-hosted`);
	}
	return parseOrigin(name, value);
};

const isLocalHostname = (hostname: string) => {
	return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
};

const cookieDomainFor = (webOrigin: string, apiOrigin: string): string | undefined => {
	const web = new URL(webOrigin);
	const api = new URL(apiOrigin);

	if (web.protocol !== api.protocol) {
		throw new Error(COOKIE_LAYOUT);
	}

	const webLocal = isLocalHostname(web.hostname);
	const apiLocal = isLocalHostname(api.hostname);
	if (webLocal !== apiLocal || (webLocal && web.hostname !== api.hostname)) {
		throw new Error(COOKIE_LAYOUT);
	}

	if (webLocal || web.hostname === api.hostname) return undefined;
	if (api.hostname.endsWith(`.${web.hostname}`)) return web.hostname;
	if (web.hostname.endsWith(`.${api.hostname}`)) return api.hostname;

	throw new Error(COOKIE_LAYOUT);
};

export const resolveDeployment = (source: NodeJS.Dict<string>): Deployment => {
	const mode = parseDeploymentMode(trimmed(source.DEPLOYMENT_MODE));
	const environment = environmentFrom(source);

	if (mode === 'cloud') {
		return {
			mode,
			origins: environment === 'prod' ? cloudProdOrigins() : cloudDevOrigins(),
		};
	}

	const web = requireOrigin('WEB_ORIGIN', trimmed(source.WEB_ORIGIN));
	const api = requireOrigin('API_ORIGIN', trimmed(source.API_ORIGIN));
	const cookieDomain = cookieDomainFor(web, api);

	return {
		mode,
		origins: {
			web,
			api,
			cookieDomain,
		},
	};
};
