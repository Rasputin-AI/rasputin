import { ErrorGroupSourceFileSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { loadExecutionRecordingSourceFile } from './lib/load-execution-recording-source-file';

const { guard, plugin } = projectPlugin;
export const getExecutionRecordingSourceFileHandler = new Elysia().use(plugin).get(
	'/:projectId/:recordingId/sourceFile',
	async ({ organizationId, projectId, res, params, query, contextId }) => {
		const result = await loadExecutionRecordingSourceFile({
			recordingId: params.recordingId,
			projectId,
			organizationId,
			path: query.path,
			packageName: query.packageName,
			contextId,
		});
		if (!result) return res.notFound('Recording not found');

		return res.ok(result);
	},
	{
		...guard,
		params: t.Object({ projectId: t.String(), recordingId: t.String() }),
		query: t.Object({
			path: t.String(),
			packageName: t.Optional(t.String()),
		}),
		response: res(ErrorGroupSourceFileSchema),
	},
);
