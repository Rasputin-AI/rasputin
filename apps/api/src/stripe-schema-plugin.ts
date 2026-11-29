import type { BetterAuthPlugin } from 'better-auth';

const stripeCustomerIdField = {
	type: 'string',
	required: false,
	input: false,
} as const;

// Matches @better-auth/stripe getSchema({ subscription.enabled, organization.enabled }).
export const stripeSchemaPlugin = {
	id: 'stripe',
	schema: {
		user: {
			fields: {
				stripeCustomerId: stripeCustomerIdField,
			},
		},
		organization: {
			fields: {
				stripeCustomerId: stripeCustomerIdField,
			},
		},
		subscription: {
			fields: {
				plan: {
					type: 'string',
					required: true,
				},
				referenceId: {
					type: 'string',
					required: true,
					input: false,
				},
				stripeCustomerId: stripeCustomerIdField,
				stripeSubscriptionId: {
					type: 'string',
					required: false,
					input: false,
				},
				status: {
					type: 'string',
					defaultValue: 'incomplete',
					input: false,
				},
				periodStart: {
					type: 'date',
					required: false,
				},
				periodEnd: {
					type: 'date',
					required: false,
				},
				trialStart: {
					type: 'date',
					required: false,
				},
				trialEnd: {
					type: 'date',
					required: false,
				},
				cancelAtPeriodEnd: {
					type: 'boolean',
					required: false,
					defaultValue: false,
				},
				cancelAt: {
					type: 'date',
					required: false,
				},
				canceledAt: {
					type: 'date',
					required: false,
				},
				endedAt: {
					type: 'date',
					required: false,
				},
				seats: {
					type: 'number',
					required: false,
				},
				billingInterval: {
					type: 'string',
					required: false,
				},
				stripeScheduleId: {
					type: 'string',
					required: false,
					input: false,
				},
			},
		},
	},
} satisfies BetterAuthPlugin;
