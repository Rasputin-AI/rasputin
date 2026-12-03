import { Elysia, t } from 'elysia';
import { invalidateDsnAuthProjections } from '@/lib/dsn-auth-cache';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { projectPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import { deleteProjectWithWorkspaces } from './lib/delete-project-with-workspaces';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = projectPlugin;
export const deleteProjectHandler = new Elysia().use(plugin).delete(
	'/:projectId',
	async ({ projectId, organizationId, res, contextId }) => {
		const dsns = await db
			.selectFrom(TABLES.ProjectDsn)
			.select('public_key')
			.where('project_id', '=', projectId)
			.execute();

		await deleteProjectWithWorkspaces(projectId, organizationId, contextId);

		await invalidateDsnAuthProjections(
			dsns.map((row) => row.public_key),
			getExecutionRecordingStringCache(),
		);

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
