import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import env from '~env';
import { hashSensitiveValue } from '~utils/crypto';
import { corePlugin } from './core.plugin';

const plugin = new Elysia({ name: 'project-api-key.plugin' })
	.use(corePlugin)
	.decorate('apiKeyId', null as unknown as string)
	.decorate('projectId', null as unknown as string)
	.decorate('organizationId', null as unknown as string);

const readBearerToken = (authorization: string | null): string | null => {
	const bearerPrefix = 'Bearer ';

	if (!authorization?.startsWith(bearerPrefix)) return null;
	const token = authorization.slice(bearerPrefix.length).trim();
	return token.length > 0 ? token : null;
};

export const projectApiKeyPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		async beforeHandle(context: Context & (typeof plugin)['decorator']) {
			const { request, set, contextId } = context;

			const apiKey = readBearerToken(request.headers.get('authorization'));
			if (!apiKey) {
				set.status = 401;
				return { message: 'Missing API key' } as const;
			}

			const pepper = await env.core.HASH_PEPPER;
			if (!pepper) {
				set.status = 500;
				return { message: 'Hash pepper is not set' } as const;
			}

			const api_key_hash = hashSensitiveValue(apiKey, pepper);

			const row = await db
				.selectFrom(TABLES.ProjectApiKey)
				.innerJoin(TABLES.Project, `${TABLES.Project}.id`, `${TABLES.ProjectApiKey}.project_id`)
				.select([
					`${TABLES.ProjectApiKey}.id as api_key_id`,
					`${TABLES.ProjectApiKey}.project_id as project_id`,
					`${TABLES.Project}.organization_id as organization_id`,
				])
				.where(`${TABLES.ProjectApiKey}.api_key_hash`, '=', api_key_hash)
				.executeTakeFirst();

			if (!row) {
				set.status = 401;
				return { message: 'Invalid API key' } as const;
			}

			context.apiKeyId = row.api_key_id;
			context.projectId = row.project_id;
			context.organizationId = row.organization_id;

			if (contextId) {
				logger.populateContext(contextId, {
					apiKeyId: row.api_key_id,
					projectId: row.project_id,
					organizationId: row.organization_id,
				});
			}
		},
	},
};
