import { ErrorGroupRuntimeReplaySchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { loadErrorGroupRuntimeReplay } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	occurrenceId: t.String(),
});

const resDTO = ErrorGroupRuntimeReplaySchema;

const { guard, plugin } = userPlugin;
export const getErrorGroupRuntimeReplayHandler = new Elysia().use(plugin).get(
	'/:errorGroupId/runtimeReplay',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { errorGroupId } = params;
		const occurrenceId = query.occurrenceId;

		logger.info('Fetching error group runtime replay', contextId, {
			errorGroupId,
			occurrenceId,
		});

		const result = await loadErrorGroupRuntimeReplay({
			errorGroupId,
			organizationId: session.activeOrganizationId,
			occurrenceId,
		});

		return res.ok(result);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
