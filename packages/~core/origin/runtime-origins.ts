/// <reference types="bun" />

import type { DeploymentOrigins } from '~env/deployment';
import type { PublicFeatures } from '../data-types/public-features';
import { readPublicOriginsFromDocument } from './public-origins-config';

type RuntimePublic = {
	origins: DeploymentOrigins;
	features: PublicFeatures;
};

let runtimePublic: RuntimePublic;

// Vite inlines SSR as a boolean so the client bundle never loads ~env.
if ((import.meta.env.SSR as boolean | string | undefined) === false) {
	const { apiOrigin, webOrigin, features } = readPublicOriginsFromDocument();
	runtimePublic = {
		origins: {
			web: webOrigin,
			api: apiOrigin,
			cookieDomain: undefined,
		},
		features,
	};
} else {
	const env = (await import('~env')).default;
	runtimePublic = {
		origins: env.origins,
		features: env.publicFeatures,
	};
}

export const runtimeOrigins = runtimePublic.origins;
export const runtimePublicFeatures = runtimePublic.features;
