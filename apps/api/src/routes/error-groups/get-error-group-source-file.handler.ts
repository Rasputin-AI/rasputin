import { ErrorGroupSourceFileSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { loadErrorGroupSourceFile } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	occurrenceId: t.String(),
	path: t.String(),
	packageName: t.Optional(t.String()),
});

const resDTO = ErrorGroupSourceFileSchema;

const { guard, plugin } = organizationPlugin;
export const getErrorGroupSourceFileHandler = new Elysia().use(plugin).get(
	'/:errorGroupId/sourceFile',
	async ({ organizationId, res, params, query, contextId }) => {
		const { errorGroupId } = params;

		logger.info('Fetching error group source file', contextId, {
			errorGroupId,
			occurrenceId: query.occurrenceId,
			path: query.path,
			packageName: query.packageName,
		});

		const result = await loadErrorGroupSourceFile({
			errorGroupId,
			organizationId,
			occurrenceId: query.occurrenceId,
			path: query.path,
			packageName: query.packageName,
			contextId,
		});

		return res.ok(result);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
