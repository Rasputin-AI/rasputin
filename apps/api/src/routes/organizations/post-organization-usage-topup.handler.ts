import { Elysia, t } from 'elysia';
import { buildWebUrl } from '@/lib';
import { res, userPlugin } from '@/plugins';
import { ROUTES, TABLES, USAGE_TOPUP, USAGE_TOPUP_METADATA_TYPE } from '~core/constants';
import { chargeCentsFromCreditUsd } from '~core/lib';
import { db } from '~db';
import { OrganizationUsage } from '~db/services';
import env from '~env';
import { stripeClient } from '~integrations/server';

const reqDTO = t.Object({
	creditUsd: t.Number({ minimum: USAGE_TOPUP.minCreditUsd }),
});

const resDTO = t.Object({
	url: t.String(),
});

const { guard, plugin } = userPlugin;
export const postOrganizationUsageTopupHandler = new Elysia().use(plugin).post(
	'/usage/topup',
	async ({ session, userId, body, res, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		if (!env.features.stripe || !stripeClient) {
			return res.badRequest('Billing is not configured');
		}

		const creditUsd = Math.round(body.creditUsd * 100) / 100;
		if (creditUsd < USAGE_TOPUP.minCreditUsd) {
			return res.badRequest(`Minimum is $${USAGE_TOPUP.minCreditUsd}.`);
		}

		const usage = await OrganizationUsage.getOrganizationUsage(
			session.activeOrganizationId,
			userId,
			contextId,
		);

		if (!usage) {
			return res.notFound('Organization not found.');
		}

		if (!usage.canManageBilling) {
			return res.forbidden('Only owners and admins can add usage.');
		}

		if (usage.usageExempt) {
			return res.badRequest('This organization is usage exempt.');
		}

		if (!usage.entitled) {
			return res.badRequest('Subscribe before adding usage.');
		}

		const organization = await db
			.selectFrom(TABLES.Organization)
			.select('stripeCustomerId')
			.where('id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		if (!organization?.stripeCustomerId) {
			return res.badRequest('Subscribe before adding usage.');
		}

		const creditCents = Math.round(creditUsd * 100);
		const feeCents = chargeCentsFromCreditUsd(creditUsd) - creditCents;

		const usageUrl = buildWebUrl(ROUTES.web.dashboard.orgUsage(session.activeOrganizationId));
		const checkout = await stripeClient.checkout.sessions.create({
			mode: 'payment',
			customer: organization.stripeCustomerId,
			success_url: usageUrl,
			cancel_url: usageUrl,
			invoice_creation: {
				enabled: true,
			},
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: 'usd',
						unit_amount: creditCents,
						product_data: {
							name: 'Usage credits',
						},
					},
				},
				{
					quantity: 1,
					price_data: {
						currency: 'usd',
						unit_amount: feeCents,
						product_data: {
							name: 'Payment processing fee',
						},
					},
				},
			],
			metadata: {
				type: USAGE_TOPUP_METADATA_TYPE,
				organizationId: session.activeOrganizationId,
				creditUsd: String(creditUsd),
			},
			client_reference_id: session.activeOrganizationId,
		});

		if (!checkout.url) {
			return res.serverError('Could not start checkout.');
		}

		return res.ok({ url: checkout.url });
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
