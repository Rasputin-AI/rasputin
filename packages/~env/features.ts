import type { PublicFeatures } from '~core/data-types';
import type { DeploymentMode } from './deployment';

export type Features = {
	stripe: boolean;
	cloudEntitlements: boolean;
	googleSignIn: boolean;
	email: boolean;
	sandboxInvestigations: boolean;
	slack: boolean;
	discord: boolean;
	composio: boolean;
	internalSlack: boolean;
	dogfooding: boolean;
	posthog: boolean;
};

type FeatureCredentials = {
	google: { CLIENT_ID: string | undefined; CLIENT_SECRET: string | undefined };
	resend: { API_KEY: string | undefined; FROM: string | undefined };
	boxd: { API_KEY: string | undefined; SLUG: string | undefined };
	slack: {
		productionApp: {
			CLIENT_ID: string | undefined;
			CLIENT_SECRET: string | undefined;
			SIGNING_SECRET: string | undefined;
			STATE_SECRET: string | undefined;
		};
	};
	discord: {
		APPLICATION_ID: string | undefined;
		PUBLIC_KEY: string | undefined;
		BOT_TOKEN: string | undefined;
		STATE_SECRET: string | undefined;
	};
	composio: { API_KEY: string | undefined; SESSION_API_KEY: string | undefined };
};

const configured = (...values: Array<string | undefined>): boolean => values.every(Boolean);

export const resolveFeatures = (
	mode: DeploymentMode,
	environment: 'dev' | 'prod',
	credentials: FeatureCredentials,
): Features => {
	const cloud = mode === 'cloud';

	return {
		stripe: cloud,
		cloudEntitlements: cloud,
		googleSignIn:
			cloud || configured(credentials.google.CLIENT_ID, credentials.google.CLIENT_SECRET),
		email: cloud || configured(credentials.resend.API_KEY, credentials.resend.FROM),
		sandboxInvestigations: cloud || configured(credentials.boxd.API_KEY, credentials.boxd.SLUG),
		slack:
			cloud ||
			configured(
				credentials.slack.productionApp.CLIENT_ID,
				credentials.slack.productionApp.CLIENT_SECRET,
				credentials.slack.productionApp.SIGNING_SECRET,
				credentials.slack.productionApp.STATE_SECRET,
			),
		discord:
			cloud ||
			configured(
				credentials.discord.APPLICATION_ID,
				credentials.discord.PUBLIC_KEY,
				credentials.discord.BOT_TOKEN,
				credentials.discord.STATE_SECRET,
			),
		composio:
			cloud || configured(credentials.composio.API_KEY, credentials.composio.SESSION_API_KEY),
		internalSlack: cloud,
		dogfooding: cloud && environment === 'prod',
		posthog: cloud && environment === 'prod',
	};
};

export const toPublicFeatures = (features: Features): PublicFeatures => ({
	googleSignIn: features.googleSignIn,
	email: features.email,
	stripe: features.stripe,
	sandboxInvestigations: features.sandboxInvestigations,
	slack: features.slack,
	discord: features.discord,
	composio: features.composio,
	posthog: features.posthog,
	dogfooding: features.dogfooding,
});
