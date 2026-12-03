import { OrganizationUsageSchema } from '@schemas';
import { Elysia } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { OrganizationUsage } from '~db/services';

const resDTO = OrganizationUsageSchema;

const { guard, plugin } = organizationPlugin;
export const getOrganizationUsageHandler = new Elysia().use(plugin).get(
	'/usage',
	async ({ organizationId, userId, res, contextId }) => {
		const usage = await OrganizationUsage.getOrganizationUsage(organizationId, userId, contextId);

		if (!usage) {
			return res.notFound('Organization not found.');
		}

		return res.ok(usage);
	},
	{ ...guard, response: res(resDTO) },
);
