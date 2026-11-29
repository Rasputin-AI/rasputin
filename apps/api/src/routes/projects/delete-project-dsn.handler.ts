import { Elysia, t } from 'elysia';
import { invalidateDsnAuthProjections } from '@/lib/dsn-auth-cache';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';

const paramsDTO = t.Object({
	projectId: t.String(),
	dsnId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteProjectDsnHandler = new Elysia().use(plugin).delete(
	'/:projectId/dsns/:dsnId',
	async ({ params, session, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const projectId = params.projectId;

		const { count } = await db
			.selectFrom(TABLES.ProjectDsn)
			.select((eb) => eb.fn.countAll<number>().as('count'))
			.where('project_id', '=', projectId)
			.executeTakeFirstOrThrow();

		if (count <= 1) {
			return res.badRequest('Cannot delete the last DSN for a project');
		}

		const deleted = await db
			.deleteFrom(TABLES.ProjectDsn)
			.where('id', '=', params.dsnId)
			.where('project_id', '=', projectId)
			.returning(['public_key'])
			.executeTakeFirst();

		if (!deleted) {
			return res.notFound('DSN not found');
		}

		await invalidateDsnAuthProjections([deleted.public_key], getExecutionRecordingStringCache());

		return res.ok({ success: true });
	},
	{ ...guard, params: paramsDTO, response: res(resDTO) },
);
