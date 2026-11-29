import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { AI_WORK_BLOCK_MESSAGE } from '~core/constants';
import { logger } from '~core/logger';
import { Conversations, OrganizationUsage } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import { loadInvestigationWorkspace } from './lib/load-investigation-workspace';

const paramsDTO = t.Object({
	investigationId: t.String(),
});

const bodyDTO = t.Object({
	text: t.String({ minLength: 1, maxLength: 32_000 }),
});

const resDTO = t.Object({
	accepted: t.Literal(true),
});

const { guard, plugin } = userPlugin;
export const postInvestigationSessionMessageHandler = new Elysia().use(plugin).post(
	'/:investigationId/session/messages',
	async ({ session, userId, res, params, body, contextId }) => {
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

			const { client, sessionId, readOnly, initialRun } = result.workspace;

			if (readOnly || !client || !sessionId) {
				return res.conflict('This investigation workspace is closed.');
			}

			if (initialRun) {
				return res.conflict(
					'Wait for the initial investigation to finish before sending a follow-up.',
				);
			}

			const text = body.text.trim();

			if (!text) {
				return res.badRequest('Message cannot be empty.');
			}

			const statuses = await client.getStatuses();
			const status = statuses[sessionId];

			if (status && status.type !== 'idle') {
				return res.conflict(
					'The agent is still working. Wait for it to finish or stop the current turn.',
				);
			}

			const { conversationId, machineId } = result.workspace;
			if (!machineId) return res.conflict('This investigation workspace is closed.');

			const gate = await OrganizationUsage.assertCanStartAiWork(
				session.activeOrganizationId,
				contextId,
			);

			if (!gate.ok) {
				return res.paymentRequired({
					message: AI_WORK_BLOCK_MESSAGE[gate.code],
					code: gate.code,
				});
			}

			const turn = await Conversations.beginTurn({
				conversationId,
				text,
				sender: { type: 'user', user_id: userId },
			});

			if (!turn) return res.conflict('The agent is still working.');
			await OpenCodeClient.startTurn({ conversationId, machineId, sessionId, client }, turn);

			return res.ok({ accepted: true as const });
		} catch (error) {
			logger.error('Failed to send investigation message', contextId, { investigationId, error });

			return res.unavailable('Investigation workspace is unavailable. Please try again.');
		}
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
