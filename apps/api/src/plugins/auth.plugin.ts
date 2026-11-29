import Elysia, { type Context } from 'elysia';
import type { AnyLocalHook } from 'elysia/types';
import type { AuthSession, AuthUser } from '~core/data-types';
import { logger } from '~core/logger';
import { auth } from '../auth';
import { corePlugin } from './core.plugin';

type LoadedAuth = { user: AuthUser; session: AuthSession };

const plugin = new Elysia({ name: 'auth.plugin' })
	.use(corePlugin)
	.decorate('userId', null as unknown as string | null)
	.decorate('user', null as unknown as AuthUser | null)
	.decorate('session', null as unknown as AuthSession | null)
	.derive({ as: 'global' }, async ({ request, contextId }) => {
		const loaded = await auth.api.getSession({ headers: request.headers });

		if (!loaded) {
			return { userId: null, user: null, session: null };
		}

		// Better Auth's $Infer session is too large for tsserver to copy into Elysia.
		const { user, session } = loaded as LoadedAuth;
		const userId = user.id;
		if (contextId) {
			logger.populateContext(contextId, { userId });
		}

		return { userId, user, session };
	});

export const authPlugin: {
	plugin: typeof plugin;
	guard: { beforeHandle: AnyLocalHook['beforeHandle'] };
} = {
	plugin,
	guard: {
		beforeHandle(context: Context & (typeof plugin)['decorator']) {
			const { userId, user, set } = context;
			if (userId === null || user === null) {
				set.status = 401;
				return { status: 'error', message: 'Unauthorized' } as const;
			}
		},
	},
};
