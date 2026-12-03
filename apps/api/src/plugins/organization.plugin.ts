import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import { logger } from '~core/logger';
import { Organizations } from '~db/services';
import { userPlugin as user } from './user.plugin';

const { plugin: userPlugin, guard } = user;

const plugin = new Elysia({ name: 'organization.plugin' })
	.use(userPlugin)
	.decorate('organizationId', null as unknown as string);

type OrganizationContext = Context &
	(typeof plugin)['decorator'] & {
		contextId?: string;
	};

export const organizationPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		async beforeHandle(context: OrganizationContext) {
			const errorResponse = await guard.beforeHandle(context);
			if (errorResponse) return errorResponse;

			const { session, userId, set, contextId } = context;
			const organizationId = session.activeOrganizationId;
			if (!organizationId) {
				set.status = 400;
				return { message: 'No organization selected' } as const;
			}

			const member = await Organizations.existsMember({ userId, organizationId });
			if (!member) {
				set.status = 403;
				return { message: 'Forbidden' } as const;
			}

			context.organizationId = organizationId;

			if (contextId) {
				logger.populateContext(contextId, { organizationId });
			}
		},
	},
};
