import { ProjectDsnSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import { generateRandomBase64UrlString } from '~utils/crypto';
import { formatProjectDsn } from './lib/format-project-dsn';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	dsn: ProjectDsnSummary,
});

const { guard, plugin } = projectPlugin;
export const createProjectDsnHandler = new Elysia().use(plugin).post(
	'/:projectId/dsns',
	async ({ projectId, res }) => {
		const publicKey = `rdn_${generateRandomBase64UrlString(32)}`;
		const created = await db
			.insertInto(TABLES.ProjectDsn)
			.values({
				project_id: projectId,
				public_key: publicKey,
			})
			.returning(['id', 'created_at'])
			.executeTakeFirstOrThrow();

		return res.ok({
			dsn: {
				id: created.id,
				dsn: formatProjectDsn(publicKey, projectId),
				created_at: created.created_at,
			},
		});
	},
	{ ...guard, params: paramsDTO, response: res(resDTO) },
);
