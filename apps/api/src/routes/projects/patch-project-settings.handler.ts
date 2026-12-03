import { ProjectSettings } from '@schemas';
import { Elysia, t } from 'elysia';
import { invalidateDsnAuthProjections } from '@/lib/dsn-auth-cache';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { projectPlugin, res } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import { normalizeAllowedOrigins } from './lib/normalize-allowed-origins';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const bodyDTO = t.Object({
	allowedOrigins: t.Array(t.String()),
});

const resDTO = t.Object({
	settings: ProjectSettings,
});

const { guard, plugin } = projectPlugin;
export const patchProjectSettingsHandler = new Elysia().use(plugin).patch(
	'/:projectId/settings',
	async ({ body, projectId, res }) => {
		const normalized = normalizeAllowedOrigins(body.allowedOrigins);
		if ('error' in normalized) {
			return res.badRequest(normalized.error);
		}

		const updated = await db
			.updateTable(TABLES.Project)
			.set({ allowed_origins: normalized.origins, updated_at: new Date() })
			.where('id', '=', projectId)
			.returning(['id', 'allowed_origins'])
			.executeTakeFirstOrThrow();

		const dsns = await db
			.selectFrom(TABLES.ProjectDsn)
			.select('public_key')
			.where('project_id', '=', projectId)
			.execute();

		await invalidateDsnAuthProjections(
			dsns.map((row) => row.public_key),
			getExecutionRecordingStringCache(),
		);

		return res.ok({
			settings: { allowed_origins: updated.allowed_origins },
		});
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
