import { Elysia, t } from 'elysia';
import { corePlugin, res } from '@/plugins';
import { logger } from '~core/logger';
import { completeWorkspaceTurn } from './lib/complete-workspace-turn';

const paramsDTO = t.Object({ conversationId: t.String({ format: 'uuid' }) });

const reqDTO = t.Object({
	machineId: t.String({ minLength: 1, maxLength: 200 }),
	sessionId: t.String({ minLength: 1, maxLength: 200 }),
	promptId: t.String({ minLength: 1, maxLength: 200 }),
	status: t.Optional(t.Union([t.Literal('failed'), t.Literal('cancelled')])),
	failure: t.Optional(t.String({ maxLength: 2_000 })),
});

const resDTO = t.Object({ accepted: t.Literal(true) });

export const postWorkspaceCompletionHandler = new Elysia().use(corePlugin).post(
	'/workspaces/:conversationId/completion',
	async ({ params, body, headers, res, contextId }) => {
		try {
			const result = await completeWorkspaceTurn(
				params.conversationId,
				headers.authorization,
				body,
				contextId,
			);

			if (result === 'unauthorized') return res.unauthorized('Invalid workspace credentials.');
			if (result === 'retry') return res.conflict('The workspace turn is not ready to persist.');

			return res.ok(result);
		} catch (error) {
			logger.error('Failed to persist workspace completion', contextId, {
				conversationId: params.conversationId,
				error,
			});

			return res.unavailable('Completion could not be saved. Retry delivery.');
		}
	},
	{ params: paramsDTO, body: reqDTO, response: res(resDTO) },
);
