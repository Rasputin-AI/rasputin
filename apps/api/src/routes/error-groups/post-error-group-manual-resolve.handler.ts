import { InvestigationActionResultSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { runManualResolveErrorGroup } from '@/lib/investigation-actions';
import { organizationPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

const reqDTO = t.Object({
	errorGroupId: t.String(),
});

const resDTO = InvestigationActionResultSchema;

const { guard, plugin } = organizationPlugin;
export const postErrorGroupManualResolveHandler = new Elysia().use(plugin).post(
	'/:errorGroupId/manualResolve',
	async ({ organizationId, res, params, contextId }) => {
		const { errorGroupId } = params;

		const group = await db
			.selectFrom(TABLES.ErrorGroup)
			.select('id')
			.where('id', '=', errorGroupId)
			.where('organization_id', '=', organizationId)
			.executeTakeFirst();

		if (!group) {
			return res.notFound('Error not found.');
		}

		logger.info('Manually resolving error group', contextId, { errorGroupId });

		const { result, message } = await runManualResolveErrorGroup(errorGroupId, contextId);

		return res.ok({
			message,
			stateChanged: result.status === 'resolved',
		});
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
