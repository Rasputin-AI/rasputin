import { AuthSchemeTypes } from '@composio/core';
import type { ToolkitRecord } from './composio-types';
import { getComposioUserId } from './get-composio-user-id';
import { getToolkit } from './get-toolkit';
import { getComposioClient } from './init-composio-client';
import { resolveInvestigationToolkitSlug } from './investigation-toolkit-slugs';
import { UnknownToolkitError } from './unknown-toolkit-error';

type AuthScheme = (typeof AuthSchemeTypes)[keyof typeof AuthSchemeTypes];

const CUSTOM_SCHEME_PREFERENCE: AuthScheme[] = [
	AuthSchemeTypes.API_KEY,
	AuthSchemeTypes.BEARER_TOKEN,
	AuthSchemeTypes.BASIC,
	AuthSchemeTypes.NO_AUTH,
];

const toAuthScheme = (value: string): AuthScheme | null => {
	for (const scheme of Object.values(AuthSchemeTypes)) {
		if (scheme === value) return scheme;
	}

	return null;
};

const customAuthScheme = (toolkit: ToolkitRecord): AuthScheme | null => {
	const available = [
		...(toolkit.authSchemes ?? []),
		...(toolkit.authConfigDetails ?? []).map((detail) => detail.mode),
	]
		.map(toAuthScheme)
		.filter((scheme): scheme is AuthScheme => scheme !== null);

	return (
		CUSTOM_SCHEME_PREFERENCE.find((scheme) => available.includes(scheme)) ?? available[0] ?? null
	);
};

const createAuthConfig = async (toolkit: ToolkitRecord) => {
	const client = getComposioClient();

	if (toolkit.composioManagedAuthSchemes?.length) {
		return client.authConfigs.create(toolkit.slug, {
			type: 'use_composio_managed_auth',
			name: toolkit.name,
		});
	}

	const authScheme = customAuthScheme(toolkit);
	if (!authScheme) {
		throw new Error(`No auth scheme available for toolkit ${toolkit.slug}`);
	}

	return client.authConfigs.create(toolkit.slug, {
		type: 'use_custom_auth',
		authScheme,
		name: toolkit.name,
		credentials: {},
	});
};

export const createConnectLink = async (input: {
	organizationId: string;
	toolkitSlug: string;
	callbackUrl: string;
}): Promise<string> => {
	const slug = resolveInvestigationToolkitSlug(input.toolkitSlug);
	if (!slug) throw new UnknownToolkitError(input.toolkitSlug);

	const client = getComposioClient();
	const toolkit = await getToolkit(slug);

	const existing = await client.authConfigs.list({ toolkit: toolkit.slug });
	const authConfigId = existing.items[0]?.id ?? (await createAuthConfig(toolkit)).id;

	const request = await client.connectedAccounts.link(
		getComposioUserId(input.organizationId),
		authConfigId,
		{ callbackUrl: input.callbackUrl, allowMultiple: true },
	);

	if (!request.redirectUrl) {
		throw new Error('Composio did not return a connect URL');
	}

	return request.redirectUrl;
};
