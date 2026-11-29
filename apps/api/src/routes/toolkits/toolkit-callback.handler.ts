import { Elysia, t } from 'elysia';
import { redirectToWeb } from '@/lib';
import { userPlugin } from '@/plugins';
import { ROUTES } from '~core/constants';
import { logger } from '~core/logger';
import { Organizations, OrganizationToolkitConnections } from '~db/services';
import env from '~env';
import { Composio } from '~integrations/server';

const reqDTO = t.Object({
	state: t.Optional(t.String()),
	status: t.Optional(t.String()),
	connected_account_id: t.Optional(t.String()),
});

const { guard, plugin } = userPlugin;
export const toolkitCallbackHandler = new Elysia().use(plugin).get(
	'/callback',
	async ({ query, userId, set, contextId }) => {
		let returnTo = ROUTES.web.dashboard.root;

		if (!env.features.composio) {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Investigation tools are not configured',
			});
			return;
		}

		if (!query.state) {
			redirectToWeb(set, returnTo, { toolkit: 'error', toolkit_error: 'Missing state' });
			return;
		}

		const state = Composio.parseConnectState(query.state);
		if (!state) {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Invalid or expired state',
			});
			return;
		}

		returnTo = state.returnTo;

		if (state.userId !== userId) {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Invalid or expired state',
			});
			return;
		}

		if (query.status === 'failed') {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Toolkit connection was cancelled or denied',
			});
			return;
		}

		const isMember = await Organizations.isOrganizationMember(
			state.organizationId,
			state.userId,
			contextId,
		);

		if (!isMember) {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Not a member of this organization',
			});
			return;
		}

		if (!query.connected_account_id) {
			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Toolkit connection was cancelled or not completed',
			});
			return;
		}

		try {
			await Composio.getVerifiedConnection({
				connectedAccountId: query.connected_account_id,
				organizationId: state.organizationId,
				toolkitSlug: state.toolkitSlug,
			});

			await OrganizationToolkitConnections.upsert({
				organizationId: state.organizationId,
				toolkitSlug: state.toolkitSlug,
				composioConnectedAccountId: query.connected_account_id,
				displayName: state.displayName,
				connectedByUserId: state.userId,
				contextId,
			});

			redirectToWeb(set, returnTo, { toolkit: 'connected' });
		} catch (caughtError) {
			logger.error('Failed to connect toolkit', contextId, {
				error: caughtError instanceof Error ? caughtError.message : String(caughtError),
				organizationId: state.organizationId,
				toolkitSlug: state.toolkitSlug,
			});

			redirectToWeb(set, returnTo, {
				toolkit: 'error',
				toolkit_error: 'Failed to connect toolkit',
			});
		}
	},
	{ ...guard, query: reqDTO },
);
