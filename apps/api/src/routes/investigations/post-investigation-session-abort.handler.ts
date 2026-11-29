import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { Conversations } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import { loadInvestigationWorkspace } from './lib/load-investigation-workspace';

const reqDTO = t.Object({
	investigationId: t.String(),
});

const resDTO = t.Object({
	stopped: t.Literal(true),
});

const { guard, plugin } = userPlugin;
export const postInvestigationSessionAbortHandler = new Elysia().use(plugin).post(
	'/:investigationId/session/abort',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { investigationId } = params;

		try {
			const result = await loadInvestigationWorkspace({
				investigationId,
				organizationId: session.activeOrganizationId,
			});

			if (result.status === 'not_found') {
				return res.notFound('Investigation not found.');
			}

			const { client, sessionId, readOnly } = result.workspace;

			if (readOnly || !client || !sessionId) {
				return res.conflict('This investigation workspace is closed.');
			}

			const { conversationId, machineId, baseSha } = result.workspace;
			const active = await Conversations.loadTurn(conversationId);

			if (!active) return res.ok({ stopped: true as const });
			await client.abort(sessionId);

			if (machineId) {
				await OpenCodeClient.persistTurn(
					{
						conversationId,
						replyId: active.reply.id,
						machineId,
						baseSha,
						sessionId,
						client,
						contextId,
					},
					await client.getMessages(sessionId),
					{ status: 'cancelled', turn: active },
				);
			}

			return res.ok({ stopped: true as const });
		} catch (error) {
			logger.error('Failed to stop investigation session', contextId, { investigationId, error });

			return res.unavailable('Investigation workspace is unavailable. Please try again.');
		}
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
