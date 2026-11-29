import { type Context, Elysia } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import type { AuthSession, AuthUser } from '~core/data-types';
import { authPlugin as auth } from './auth.plugin';

const { plugin: authPlugin, guard } = auth;

const plugin = new Elysia({ name: 'user.plugin' })
	.use(authPlugin)
	.decorate('user', null as unknown as AuthUser)
	.decorate('userId', null as unknown as string)
	.decorate('session', null as unknown as AuthSession);

export const userPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		async beforeHandle(context: Context & (typeof plugin)['decorator']) {
			const errorResponse = await guard.beforeHandle(context);
			if (errorResponse) return errorResponse;

			const { user, userId, session } = context;
			context.user = user;
			context.userId = userId;
			context.session = session;
		},
	},
};
