import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import { logger } from '~core/logger';
import { Projects } from '~db/services';
import { userPlugin as user } from './user.plugin';

const { plugin: userPlugin, guard } = user;

const plugin = new Elysia({ name: 'project.plugin' })
	.use(userPlugin)
	.decorate('projectId', null as unknown as string)
	.decorate('organizationId', null as unknown as string);

type ProjectContext = Context &
	(typeof plugin)['decorator'] & {
		params: Record<string, string | undefined>;
		contextId?: string;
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

			const { session, userId, set, params, contextId } = context;
			if (!session.activeOrganizationId) {
				set.status = 400;
				return { message: 'No organization selected' } as const;
			}

			const projectId = params.projectId;
			const project =
				typeof projectId === 'string'
					? await Projects.findAccessibleForUser({ userId, projectId })
					: undefined;

			if (!project || project.organizationId !== session.activeOrganizationId) {
				set.status = 404;
				return { message: 'Project not found' } as const;
			}

			context.projectId = project.id;
			context.organizationId = project.organizationId;

			if (contextId) {
				logger.populateContext(contextId, {
					projectId: project.id,
					organizationId: project.organizationId,
				});
			}
		},
	},
};
