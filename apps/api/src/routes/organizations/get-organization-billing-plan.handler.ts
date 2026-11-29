import { OrganizationBillingPlanSchema } from '@schemas';
import { Elysia } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { OrganizationUsage } from '~db/services';

const { guard, plugin } = userPlugin;
export const getOrganizationBillingPlanHandler = new Elysia().use(plugin).get(
	'/billingPlan',
	async ({ session, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const billingPlan = await OrganizationUsage.getOrganizationBillingPlan(
			session.activeOrganizationId,
		);

		if (!billingPlan) {
			return res.notFound('Organization not found.');
		}

		return res.ok(billingPlan);
	},
	{ ...guard, response: res(OrganizationBillingPlanSchema) },
);
