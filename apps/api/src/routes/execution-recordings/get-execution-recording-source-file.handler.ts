import { ErrorGroupSourceFileSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { loadExecutionRecordingSourceFile } from './lib/load-execution-recording-source-file';

const { guard, plugin } = userPlugin;
export const getExecutionRecordingSourceFileHandler = new Elysia().use(plugin).get(
	'/:projectId/:recordingId/sourceFile',
	async ({ session, res, params, query, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const result = await loadExecutionRecordingSourceFile({
			recordingId: params.recordingId,
			projectId: params.projectId,
			organizationId: session.activeOrganizationId,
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
