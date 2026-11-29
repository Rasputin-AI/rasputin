import { Elysia, t } from 'elysia';
import { streamExecutionRecordingLive } from '@/lib/execution-recording-live';
import { userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const { guard, plugin } = userPlugin;

export const getExecutionRecordingLiveHandler = new Elysia().use(plugin).get(
	'/:projectId/events',
	async ({ session, res, params, request }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const project = await db
			.selectFrom(TABLES.Project)
			.select('id')
			.where('id', '=', params.projectId)
			.where('organization_id', '=', session.activeOrganizationId)
			.executeTakeFirst();

		if (!project) return res.notFound('Project not found');

		return streamExecutionRecordingLive(params.projectId, request.signal);
	},
	{ ...guard, params: t.Object({ projectId: t.String() }) },
);
