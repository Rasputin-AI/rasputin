import { ProjectApiKeySummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import env from '~env';
import { generateRandomBase64UrlString, hashSensitiveValue } from '~utils/crypto';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const bodyDTO = t.Object({
	name: t.String(),
});

const resDTO = t.Object({
	api_key: t.String(),
	apiKey: ProjectApiKeySummary,
});

const { guard, plugin } = userPlugin;
export const createProjectApiKeyHandler = new Elysia().use(plugin).post(
	'/:projectId/apiKeys',
	async ({ body, params, session, res }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const trimmedName = body.name.trim();
		if (!trimmedName) {
			return res.badRequest('API key name is required');
		}

		const apiKey = `rp_${generateRandomBase64UrlString(32)}`;
		const pepper = await env.core.HASH_PEPPER;

		if (!pepper) {
			return res.serverError('Hash pepper is not set');
		}

		const api_key_hash = hashSensitiveValue(apiKey, pepper);

		const createdApiKey = await db
			.insertInto(TABLES.ProjectApiKey)
			.values({
				project_id: params.projectId,
				api_key_hash,
				name: trimmedName,
			})
			.returning(['id', 'name', 'created_at'])
			.executeTakeFirstOrThrow();

		return res.ok({ api_key: apiKey, apiKey: createdApiKey });
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
