import { OrganizationBillingPlanSchema } from '@schemas';
import { Elysia } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { OrganizationUsage } from '~db/services';

const { guard, plugin } = organizationPlugin;
export const getOrganizationBillingPlanHandler = new Elysia().use(plugin).get(
	'/billingPlan',
	async ({ organizationId, res }) => {
		const billingPlan = await OrganizationUsage.getOrganizationBillingPlan(organizationId);

		if (!billingPlan) {
			return res.notFound('Organization not found.');
		}

		return res.ok(billingPlan);
	},
	{ ...guard, response: res(OrganizationBillingPlanSchema) },
);
