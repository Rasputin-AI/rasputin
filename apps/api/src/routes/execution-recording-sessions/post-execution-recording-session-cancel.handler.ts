import { ExecutionRecordingSessionPayload } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { db } from '~db';
import { ExecutionRecordingSessions } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { parseSessionStatus } from '../execution-types/lib/parse-session-status';

const { guard, plugin } = userPlugin;
export const postExecutionRecordingSessionCancelHandler = new Elysia().use(plugin).post(
	'/:projectId/:sessionId/cancel',
	async ({ session, res, params }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const now = new Date();
		const organizationId = session.activeOrganizationId;

		const updated = await db.transaction().execute(async (trx) =>
			ExecutionRecordingSessions.cancel(trx, {
				sessionId: params.sessionId,
				projectId: params.projectId,
				organizationId,
				now,
			}),
		);

		if (!updated) return res.notFound('Session not found');
		if (updated.status === 'cancelled') {
			await bumpExecutionRecordingPolicy(params.projectId, updated.environment);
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
