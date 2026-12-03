import { ErrorGroupStackSnippetSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { loadErrorGroupStackSnippet } from './lib';

const paramsDTO = t.Object({
	errorGroupId: t.String(),
});

const queryDTO = t.Object({
	occurrenceId: t.String(),
	frameIndex: t.String(),
});

const resDTO = ErrorGroupStackSnippetSchema;

const { guard, plugin } = organizationPlugin;
export const getErrorGroupStackSnippetHandler = new Elysia().use(plugin).get(
	'/:errorGroupId/stackSnippet',
	async ({ organizationId, res, params, query, contextId }) => {
		const frameIndex = Number(query.frameIndex);
		if (!Number.isInteger(frameIndex) || frameIndex < 0) {
			return res.badRequest('Invalid frameIndex');
		}

		const { errorGroupId } = params;
		const occurrenceId = query.occurrenceId;

		logger.info('Fetching error group stack snippet', contextId, {
			errorGroupId,
			occurrenceId,
			frameIndex,
		});

		const result = await loadErrorGroupStackSnippet({
			errorGroupId,
			organizationId,
			occurrenceId,
			frameIndex,
			contextId,
		});

		return res.ok(result);
	},
	{ ...guard, params: paramsDTO, query: queryDTO, response: res(resDTO) },
);
