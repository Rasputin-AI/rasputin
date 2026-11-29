import { ProjectSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import env from '~env';
import { insertProjectCredentials } from './lib/insert-project-credentials';

const reqDTO = t.Object({
	name: t.String(),
});

const resDTO = t.Object({
	project: ProjectSchema,
	api_key: t.String(),
	dsn: t.String(),
});

const { guard, plugin } = userPlugin;
export const createProjectHandler = new Elysia().use(plugin).post(
	'/',
	async ({ body, session, res }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const pepper = await env.core.HASH_PEPPER;
		if (!pepper) {
			return res.serverError('Hash pepper is not set');
		}

		const created = await db.transaction().execute(async (trx) => {
			const project = await trx
				.insertInto(TABLES.Project)
				.values({
					name: body.name,
					organization_id: organizationId,
				})
				.returningAll()
				.executeTakeFirstOrThrow();

			const credentials = await insertProjectCredentials(trx, project.id, body.name, pepper);
			return { project, ...credentials };
		});

		return res.ok({ project: created.project, api_key: created.apiKey, dsn: created.dsn });
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
