import { Elysia, t } from 'elysia';
import { organizationPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { loadInvestigationWorkspace } from './lib/load-investigation-workspace';
import { streamInvestigationSession } from './lib/stream-investigation-session';

const reqDTO = t.Object({
	investigationId: t.String(),
});

const { guard, plugin } = organizationPlugin;

export const getInvestigationSessionEventsHandler = new Elysia().use(plugin).get(
	'/:investigationId/session/events',
	async ({ organizationId, res, params, request, contextId }) => {
		const { investigationId } = params;

		try {
			const result = await loadInvestigationWorkspace({
				investigationId,
				organizationId,
			});

			if (result.status === 'not_found') {
				return res.notFound('Investigation not found.');
			}

			const { workspace } = result;

			if (workspace.readOnly || !workspace.client || !workspace.sessionId) {
				return res.conflict('This investigation workspace is closed.');
			}

			return await streamInvestigationSession(workspace, workspace.client, request.signal);
		} catch (error) {
			logger.error('Failed to stream investigation session', contextId, { investigationId, error });

			return res.unavailable('Investigation workspace is unavailable. Please try again.');
		}
	},
	{ ...guard, params: reqDTO },
);
