import { ExecutionRecordingReplay } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { db } from '~db';
import { runtimeExecutionStateSchema } from '~db/schemas';
import { ExecutionRecordings } from '~db/services';

const { guard, plugin } = projectPlugin;
export const getExecutionRecordingHandler = new Elysia().use(plugin).get(
	'/:projectId/:recordingId',
	async ({ organizationId, projectId, res, params }) => {
		const row = await ExecutionRecordings.findForReplay(db, {
			recordingId: params.recordingId,
			projectId,
			organizationId,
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
