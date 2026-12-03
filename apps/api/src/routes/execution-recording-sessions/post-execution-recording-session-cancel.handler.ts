import { ExecutionRecordingSessionPayload } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { db } from '~db';
import { ExecutionRecordingSessions } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { parseSessionStatus } from '../execution-types/lib/parse-session-status';

const { guard, plugin } = projectPlugin;
export const postExecutionRecordingSessionCancelHandler = new Elysia().use(plugin).post(
	'/:projectId/:sessionId/cancel',
	async ({ organizationId, projectId, res, params }) => {
		const now = new Date();

		const updated = await db.transaction().execute(async (trx) =>
			ExecutionRecordingSessions.cancel(trx, {
				sessionId: params.sessionId,
				projectId,
				organizationId,
				now,
			}),
		);

		if (!updated) return res.notFound('Session not found');
		if (updated.status === 'cancelled') {
			await bumpExecutionRecordingPolicy(projectId, updated.environment);
		}

		return res.ok({
			id: updated.id,
			status: parseSessionStatus(updated.status),
			requested_count: updated.requested_count,
			expires_at: updated.expires_at,
		});
	},
	{
		...guard,
		params: t.Object({ projectId: t.String(), sessionId: t.String() }),
		response: res(ExecutionRecordingSessionPayload),
	},
);
