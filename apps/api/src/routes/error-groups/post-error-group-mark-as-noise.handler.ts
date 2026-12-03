import { InvestigationActionResultSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { ErrorGroups } from '~db/services';

const { guard, plugin } = organizationPlugin;
export const postErrorGroupMarkAsNoiseHandler = new Elysia().use(plugin).post(
	'/:errorGroupId/markAsNoise',
	async ({ organizationId, res, params, contextId }) => {
		const result = await ErrorGroups.markAsNoise(params.errorGroupId, organizationId, contextId);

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
