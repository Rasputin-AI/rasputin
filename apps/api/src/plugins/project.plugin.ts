import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { organizationPlugin as organization } from './organization.plugin';

const { plugin: organizationPlugin, guard } = organization;

const plugin = new Elysia({ name: 'project.plugin' })
	.use(organizationPlugin)
	.decorate('projectId', null as unknown as string);

type ProjectContext = Context &
	(typeof plugin)['decorator'] & {
		params: Record<string, string | undefined>;
		contextId?: string;
		organizationId: string;
	};

export const projectPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		async beforeHandle(context: ProjectContext) {
			const errorResponse = await guard.beforeHandle(context);
			if (errorResponse) return errorResponse;

			const { organizationId, set, params, contextId } = context;
			const projectId = params.projectId;
			const project =
				typeof projectId === 'string'
					? await db
							.selectFrom(TABLES.Project)
							.select('id')
							.where('id', '=', projectId)
							.where('organization_id', '=', organizationId)
							.executeTakeFirst()
					: undefined;

			if (!project) {
				set.status = 404;
				return { message: 'Project not found' } as const;
			}

			context.projectId = project.id;

			if (contextId) {
				logger.populateContext(contextId, {
					projectId: project.id,
					organizationId,
				});
			}
		},
	},
};
