import { ErrorGroupSourceFileSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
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

const { guard, plugin } = userPlugin;
export const getErrorGroupSourceFileHandler = new Elysia().use(plugin).get(
	'/:errorGroupId/sourceFile',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { errorGroupId } = params;

		logger.info('Fetching error group source file', contextId, {
			errorGroupId,
			occurrenceId: query.occurrenceId,
			path: query.path,
			packageName: query.packageName,
		});

		const result = await loadErrorGroupSourceFile({
			errorGroupId,
			organizationId: session.activeOrganizationId,
			occurrenceId: query.occurrenceId,
			path: query.path,
			packageName: query.packageName,
			contextId,
		});

		return res.ok(result);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
