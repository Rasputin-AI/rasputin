import { ExecutionRecordingReplay } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { db } from '~db';
import { runtimeExecutionStateSchema } from '~db/schemas';
import { ExecutionRecordings } from '~db/services';

const { guard, plugin } = userPlugin;
export const getExecutionRecordingHandler = new Elysia().use(plugin).get(
	'/:projectId/:recordingId',
	async ({ session, res, params }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const row = await ExecutionRecordings.findForReplay(db, {
			recordingId: params.recordingId,
			projectId: params.projectId,
			organizationId: session.activeOrganizationId,
		});
		if (!row) return res.notFound('Recording not found');

		const parsed = runtimeExecutionStateSchema.safeParse(row.state);
		if (!parsed.success) {
			return res.ok({ runtime_state: null, reason: 'invalid_runtime_state' });
		}

		return res.ok({ runtime_state: parsed.data, reason: null });
	},
	{
		...guard,
		params: t.Object({ projectId: t.String(), recordingId: t.String() }),
		response: res(ExecutionRecordingReplay),
	},
);
