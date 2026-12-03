import { Elysia, t } from 'elysia';
import { streamExecutionRecordingLive } from '@/lib/execution-recording-live';
import { projectPlugin } from '@/plugins';

const { guard, plugin } = projectPlugin;

export const getExecutionRecordingLiveHandler = new Elysia().use(plugin).get(
	'/:projectId/events',
	async ({ projectId, request }) => {
		return streamExecutionRecordingLive(projectId, request.signal);
	},
	{ ...guard, params: t.Object({ projectId: t.String() }) },
);
