import { mcp } from '@better-auth/mcp';
import { stripe } from '@better-auth/stripe';
import { type BetterAuthPlugin, betterAuth } from 'better-auth';
import { emailOTP, jwt, organization } from 'better-auth/plugins';
import { createAccessControl } from 'better-auth/plugins/access';
import { defaultStatements } from 'better-auth/plugins/organization/access';
import type { Stripe as StripeType } from 'stripe';
import { buildWebUrl, fulfillStripeUsageTopup, stampMidCyclePlanChange } from '@/lib';
import { runJobWithRasputinScope } from '@/lib/run-job-with-rasputin-scope';
import {
	COOL_ALERTS_SLACK_MENTIONS,
	MCP_SCOPES,
	PRO_PLAN,
	ROUTES,
	SCALE_PLAN,
	SLACK_ALERT_CHANNELS,
	TABLES,
} from '~core/constants';
import { logger } from '~core/logger';
import { API_ORIGIN, MCP_RESOURCE, WEB_ORIGIN } from '~core/origin';
import { db } from '~db';
import { Organizations } from '~db/services';
import { EMAIL_TEMPLATES, resend } from '~emails';
import env from '~env';
import { Slack, Stripe, stripeClient } from '~integrations/server';
import { stripeSchemaPlugin } from './stripe-schema-plugin';

const secret = env.core.BETTER_AUTH_SECRET;
const hashPepper = env.core.HASH_PEPPER;
const stripeWebhookSecret = env.stripe.WEBHOOK_SECRET;
const googleClientId = env.google.CLIENT_ID;
const googleClientSecret = env.google.CLIENT_SECRET;

const organizationAccess = createAccessControl(defaultStatements);

const organizationRoles = {
	owner: organizationAccess.newRole({
		organization: ['update', 'delete'],
		member: ['create', 'update', 'delete'],
		invitation: ['create', 'cancel'],
		team: ['create', 'update', 'delete'],
		ac: ['create', 'read', 'update', 'delete'],
	}),
	admin: organizationAccess.newRole({
		organization: ['update'],
		invitation: ['create', 'cancel'],
		member: ['create', 'update', 'delete'],
		team: ['create', 'update', 'delete'],
		ac: ['create', 'read', 'update', 'delete'],
	}),
	member: organizationAccess.newRole({
		member: ['delete'],
	}),
};

const persistActiveOrganization = async (session: {
	userId: string;
	activeOrganizationId?: string | null;
}) => {
	if (!session.activeOrganizationId) return;
	await Organizations.persistLastActiveOrganizationId(session.userId, session.activeOrganizationId);
};

if (!secret) {
	throw new Error('BETTER_AUTH_SECRET is not set');
}

if (!hashPepper) {
	throw new Error('HASH_PEPPER is not set');
}

if (env.features.googleSignIn) {
	if (!googleClientId) {
		throw new Error('GOOGLE_CLIENT_ID is not set');
	}

	if (!googleClientSecret) {
		throw new Error('GOOGLE_CLIENT_SECRET is not set');
	}
}

const stripePlugin = (() => {
	if (!env.features.stripe) {
		return stripeSchemaPlugin;
	}

	if (!stripeClient) {
		throw new Error('STRIPE_SECRET_KEY is not set');
	}

	if (!stripeWebhookSecret) {
		throw new Error('STRIPE_WEBHOOK_SECRET is not set');
	}

	return stripe({
		stripeClient,
		stripeWebhookSecret,
		createCustomerOnSignUp: false, // This prevents users from being created as customers in Stripe when they sign up. We only want orgs to be customers
		organization: { enabled: true },
		onEvent: async (event: StripeType.Event) => {
			await runJobWithRasputinScope(
				'stripe-webhook',
				async () => {
					const contextId = logger.createContext();
					await fulfillStripeUsageTopup(event, contextId);
					await stampMidCyclePlanChange(event, contextId);
					await Stripe.invoiceStorageOverageFromStripeEvent(event, contextId);
				},
				'custom',
			);
		},
		subscription: {
			enabled: true,
			authorizeReference: async ({ user, referenceId, action }) => {
				const member = await db
					.selectFrom(TABLES.Member)
					.select('role')
					.where('userId', '=', user.id)
					.where('organizationId', '=', referenceId)
					.executeTakeFirst();

				if (!member) return false;
				if (action === 'list-subscription') return true;
				return member.role === 'owner' || member.role === 'admin';
			},
			plans: [
				{
					name: PRO_PLAN.name,
					lookupKey: PRO_PLAN.stripeLookupKey,
				},
				{
					name: SCALE_PLAN.name,
					lookupKey: SCALE_PLAN.stripeLookupKey,
				},
			],
		},
	});
})();

const organizationPlugin = organization({
	ac: organizationAccess,
	roles: organizationRoles,
	organizationHooks: {
		afterCreateOrganization: async ({ organization }) => {
			await db.transaction().execute(async (trx) => {
				await Organizations.insertBillingRows(organization.id, trx);
			});
		},
	},
	async sendInvitationEmail(data) {
		if (!env.features.email) {
			throw new Error('Email invitations are not configured');
		}

		const inviteLink = buildWebUrl(`${ROUTES.web.acceptInvitation}/${data.invitation.id}`);

		try {
			const result = await resend.sendEmail(data.email, EMAIL_TEMPLATES.SendOrganizationInvite, {
				email: data.email,
				organizationName: data.organization.name,
				inviteLink,
			});

			logger.info('Organization invitation email sent', undefined, {
				email: data.email,
				resendId: result?.id,
			});
		} catch (error) {
			logger.error('Failed to send organization invitation email', undefined, {
				email: data.email,
				error: error instanceof Error ? error.message : String(error),
			});

			throw error;
		}
	},
});

// emailOTP reads `{ user.email }` from the sign-up JSON. mcp() replaces that
// response with an OAuth redirect, so this plugin must run first.
const emailOtpPlugin = emailOTP({
	sendVerificationOnSignUp: true,
	async sendVerificationOTP({ email, otp, type }) {
		if (type !== 'email-verification') {
			return;
		}

		if (!env.features.email) {
			throw new Error('Email is not configured');
		}

		try {
			const result = await resend.sendEmail(email, EMAIL_TEMPLATES.EmailVerificationOtp, {
				otp,
			});

			logger.info('OTP email sent', undefined, {
				email,
				type,
				resendId: result?.id,
			});
		} catch (error) {
			logger.error('Failed to send OTP email', undefined, {
				email,
				type,
				error: error instanceof Error ? error.message : String(error),
			});
			throw error;
		}
	},
});

const mcpPlugin = mcp({
	loginPage: buildWebUrl(ROUTES.web.auth),
	consentPage: buildWebUrl(ROUTES.web.mcpConsent),
	signup: {
		page: buildWebUrl(ROUTES.web.verifyEmail),
		shouldRedirect: ({ user }) => !user.emailVerified,
	},
	resource: MCP_RESOURCE,
	scopes: MCP_SCOPES,
	clientRegistrationDefaultScopes: MCP_SCOPES,
	accessTokenExpiresIn: 300,
	// Public MCP clients have no secret; reuse would honor a stolen refresh token.
	refreshTokenReuseInterval: 0,
	allowDynamicClientRegistration: true,
	allowUnauthenticatedClientRegistration: true,
	clientRegistrationDefaultApplicationType: 'infer',
	rateLimit: {
		register: { window: 60, max: 5 },
	},
}) as BetterAuthPlugin;

const jwtPlugin = jwt({ disableSettingJwtHeader: true });

export const auth = betterAuth({
	baseURL: API_ORIGIN,
	secret,
	disabledPaths: ['/token'],
	onAPIError: {
		errorURL: buildWebUrl(ROUTES.web.auth),
	},
	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8,
		maxPasswordLength: 128,
		// Ordinary signup sends a verification OTP, so it requires email.
		disableSignUp: !env.features.email,
	},
	socialProviders:
		env.features.googleSignIn && googleClientId && googleClientSecret
			? {
					google: {
						clientId: googleClientId,
						clientSecret: googleClientSecret,
					},
				}
			: undefined,
	account: {
		accountLinking: {
			enabled: true,
			trustedProviders: env.features.googleSignIn ? ['google'] : [],
		},
	},
	user: {
		additionalFields: {
			lastActiveOrganizationId: {
				type: 'string',
				required: false,
				input: false,
			},
		},
	},
	database: {
		db,
		type: 'postgres',
	},
	trustedOrigins: [WEB_ORIGIN],
	advanced: env.origins.cookieDomain
		? {
				crossSubDomainCookies: {
					enabled: true,
					domain: env.origins.cookieDomain,
				},
			}
		: undefined,
	databaseHooks: {
		session: {
			create: {
				before: async (session) => {
					const user = await db
						.selectFrom(TABLES.User)
						.select('lastActiveOrganizationId')
						.where('id', '=', session.userId)
						.executeTakeFirst();

					const activeOrganizationId = await Organizations.resolveActiveOrganizationId({
						userId: session.userId,
						lastActiveOrganizationId: user?.lastActiveOrganizationId ?? null,
					});

					return {
						data: {
							...session,
							activeOrganizationId,
						},
					};
				},
				after: persistActiveOrganization,
			},
			update: {
				after: persistActiveOrganization,
			},
		},
		user: {
			create: {
				after: async (user) => {
					void Slack.sendToInternalChannel(
						SLACK_ALERT_CHANNELS.COOL_ALERTS_CHANNEL_ID,
						`${env.ENVIRONMENT === 'prod' ? COOL_ALERTS_SLACK_MENTIONS : ''}\nNew user signed up: ${user.email}`,
						'no-context-id-needed',
					);
				},
			},
		},
	},
	plugins: [organizationPlugin, stripePlugin, jwtPlugin, emailOtpPlugin, mcpPlugin],
});
