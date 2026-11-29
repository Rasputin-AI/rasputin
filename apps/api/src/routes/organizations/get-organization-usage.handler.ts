import { OrganizationUsageSchema } from '@schemas';
import { Elysia } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { OrganizationUsage } from '~db/services';

const resDTO = OrganizationUsageSchema;

const { guard, plugin } = userPlugin;
export const getOrganizationUsageHandler = new Elysia().use(plugin).get(
	'/usage',
	async ({ session, userId, res, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const usage = await OrganizationUsage.getOrganizationUsage(
			session.activeOrganizationId,
			userId,
			contextId,
		);

		if (!usage) {
			return res.notFound('Organization not found.');
		}

		return res.ok(usage);
	},
	{ ...guard, response: res(resDTO) },
);
