import type { PublicFeatures } from '../data-types/public-features';

export type PublicOriginsConfig = {
	apiOrigin: string;
	webOrigin: string;
	features: PublicFeatures;
};

type OriginsElement = { textContent: string | null };

type OriginsDocument = { getElementById(id: string): OriginsElement | null };

const PUBLIC_ORIGINS_HTML_PLACEHOLDER = '"__RASPUTIN_PUBLIC_ORIGINS_JSON__"';
const PUBLIC_ORIGINS_ELEMENT_ID = 'rasputin-public-origins';

const MISSING_PUBLIC_ORIGINS =
	'Rasputin public URL configuration is missing from this page. The web process must inject apiOrigin, webOrigin, and features into #rasputin-public-origins.';

export const injectPublicOriginsHtml = (html: string, origins: PublicOriginsConfig): string => {
	const payload = JSON.stringify(origins).replace(/</g, '\\u003c');
	return html.replaceAll(PUBLIC_ORIGINS_HTML_PLACEHOLDER, payload);
};

const parseBooleanFlag = (source: object, key: string): boolean => {
	if (!(key in source)) {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	const flag = Object.getOwnPropertyDescriptor(source, key)?.value;
	if (typeof flag !== 'boolean') {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	return flag;
};

const parsePublicFeatures = (value: unknown): PublicFeatures => {
	if (typeof value !== 'object' || value === null) {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	return {
		googleSignIn: parseBooleanFlag(value, 'googleSignIn'),
		email: parseBooleanFlag(value, 'email'),
		stripe: parseBooleanFlag(value, 'stripe'),
		sandboxInvestigations: parseBooleanFlag(value, 'sandboxInvestigations'),
		slack: parseBooleanFlag(value, 'slack'),
		discord: parseBooleanFlag(value, 'discord'),
		composio: parseBooleanFlag(value, 'composio'),
		posthog: parseBooleanFlag(value, 'posthog'),
		dogfooding: parseBooleanFlag(value, 'dogfooding'),
	};
};

export const readPublicOriginsFromDocument = (): PublicOriginsConfig => {
	const pageDocument = (globalThis as { document?: OriginsDocument }).document;
	const raw = pageDocument?.getElementById(PUBLIC_ORIGINS_ELEMENT_ID)?.textContent;

	let parsed: unknown;
	try {
		parsed = JSON.parse(raw ?? '');
	} catch {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	if (typeof parsed !== 'object' || parsed === null) {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	const apiOrigin = 'apiOrigin' in parsed ? parsed.apiOrigin : undefined;
	const webOrigin = 'webOrigin' in parsed ? parsed.webOrigin : undefined;
	const features = 'features' in parsed ? parsed.features : undefined;
	if (typeof apiOrigin !== 'string' || typeof webOrigin !== 'string' || !apiOrigin || !webOrigin) {
		throw new Error(MISSING_PUBLIC_ORIGINS);
	}

	return { apiOrigin, webOrigin, features: parsePublicFeatures(features) };
};
