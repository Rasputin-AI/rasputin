import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import { authorizeDsnRequest } from '@/lib';
import { resolveDsnAuthProjection } from '@/lib/dsn-auth-cache';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { corePlugin } from './core.plugin';

const plugin = new Elysia({ name: 'project-dsn.plugin' })
	.use(corePlugin)
	.decorate('projectId', null as unknown as string)
	.decorate('organizationId', null as unknown as string);

const readBearerToken = (authorization: string | null): string | null => {
	const bearerPrefix = 'Bearer ';

	if (!authorization?.startsWith(bearerPrefix)) return null;
	const token = authorization.slice(bearerPrefix.length).trim();
	return token.length > 0 ? token : null;
};

const loadDsnAuthProjection = async (token: string) => {
	const row = await db
		.selectFrom(TABLES.ProjectDsn)
		.innerJoin(TABLES.Project, `${TABLES.Project}.id`, `${TABLES.ProjectDsn}.project_id`)
		.select([
			`${TABLES.ProjectDsn}.id as dsn_id`,
			`${TABLES.ProjectDsn}.project_id as project_id`,
			`${TABLES.Project}.organization_id as organization_id`,
			`${TABLES.Project}.allowed_origins as allowed_origins`,
		])
		.where(`${TABLES.ProjectDsn}.public_key`, '=', token)
		.executeTakeFirst();

	if (!row) return null;

	return {
		dsnId: row.dsn_id,
		projectId: row.project_id,
		organizationId: row.organization_id,
		allowedOrigins: row.allowed_origins,
	};
};

export const projectDsnPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		async beforeHandle(context: Context & (typeof plugin)['decorator']) {
			const { request, set, contextId } = context;

			const token = readBearerToken(request.headers.get('authorization'));
			if (!token) {
				set.status = 401;
				return { message: 'Missing DSN' } as const;
			}

			const { projection, source } = await resolveDsnAuthProjection(
				token,
				() => loadDsnAuthProjection(token),
				getExecutionRecordingStringCache(),
			);

			if (!projection) {
				set.status = 401;
				return { message: 'Invalid DSN' } as const;
			}

			const authorized = authorizeDsnRequest({
				pathname: new URL(request.url).pathname,
				origin: request.headers.get('origin'),
				allowedOrigins: projection.allowedOrigins,
			});

			if (!authorized.ok) {
				set.status = authorized.status;
				return { message: authorized.message } as const;
			}

			context.projectId = projection.projectId;
			context.organizationId = projection.organizationId;

			if (contextId) {
				logger.populateContext(contextId, {
					dsnId: projection.dsnId,
					projectId: projection.projectId,
					organizationId: projection.organizationId,
					dsnAuthCache: source,
				});
			}
		},
	},
};
