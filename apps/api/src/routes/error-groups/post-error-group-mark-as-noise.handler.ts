import { InvestigationActionResultSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { ErrorGroups } from '~db/services';

const { guard, plugin } = userPlugin;
export const postErrorGroupMarkAsNoiseHandler = new Elysia().use(plugin).post(
	'/:errorGroupId/markAsNoise',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const result = await ErrorGroups.markAsNoise(
			params.errorGroupId,
			session.activeOrganizationId,
			contextId,
		);

		if (result.status === 'not_found') return res.notFound('Error not found.');

		return res.ok({
			message: 'Marked as noise. You will no longer receive alerts for this error.',
			stateChanged: true,
		});
	},
	{
		...guard,
		params: t.Object({ errorGroupId: t.String() }),
		response: res(InvestigationActionResultSchema),
	},
);
