import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { OrganizationUsage } from '~db/services';

const reqDTO = t.Object({
	spendLimitUsd: t.Union([t.Number({ minimum: 0 }), t.Null()]),
});

const resDTO = t.Object({
	spendLimitUsd: t.Union([t.Number(), t.Null()]),
});

const { guard, plugin } = organizationPlugin;
export const patchOrganizationBillingSettingsHandler = new Elysia().use(plugin).patch(
	'/billingSettings',
	async ({ organizationId, userId, body, res, contextId }) => {
		const usage = await OrganizationUsage.getOrganizationUsage(organizationId, userId, contextId);

		if (!usage) {
			return res.notFound('Organization not found.');
		}

		if (!usage.canManageBilling) {
			return res.forbidden('Only owners and admins can change billing settings.');
		}

		const result = await OrganizationUsage.setMetricsStorageSpendLimit(
			organizationId,
			body.spendLimitUsd,
		);

		if (!result.ok) {
			if (result.error === 'not_found') return res.notFound('Organization not found.');
			if (result.error === 'exempt') return res.badRequest('This organization is not billed.');
			if (result.error === 'below_incurred') {
				return res.badRequest(
					`Spend limit cannot be below $${result.minSpendLimitUsd.toFixed(2)} already incurred this period.`,
				);
			}
			return res.badRequest('Overage spend limits are for paid plans.');
		}

		return res.ok({ spendLimitUsd: result.spendLimitUsd });
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
