import { ErrorGroupRuntimeReplaySchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { loadErrorGroupRuntimeReplay } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	occurrenceId: t.String(),
});

const resDTO = ErrorGroupRuntimeReplaySchema;

const { guard, plugin } = organizationPlugin;
export const getErrorGroupRuntimeReplayHandler = new Elysia().use(plugin).get(
	'/:errorGroupId/runtimeReplay',
	async ({ organizationId, res, params, query, contextId }) => {
		const { errorGroupId } = params;
		const occurrenceId = query.occurrenceId;

		logger.info('Fetching error group runtime replay', contextId, {
			errorGroupId,
			occurrenceId,
		});

		const result = await loadErrorGroupRuntimeReplay({
			errorGroupId,
			organizationId,
			occurrenceId,
		});

		return res.ok(result);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
