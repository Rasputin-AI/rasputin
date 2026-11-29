import { Elysia, t } from 'elysia';
import { redirectToWeb } from '@/lib';
import { userPlugin } from '@/plugins';
import { ROUTES } from '~core/constants';
import { logger } from '~core/logger';
import { GithubInstallations, Organizations } from '~db/services';
import { Github } from '~integrations/server';

const reqDTO = t.Object({
	installation_id: t.Optional(t.String()),
	setup_action: t.Optional(t.String()),
	state: t.Optional(t.String()),
});

const { guard, plugin } = userPlugin;
export const githubCallbackHandler = new Elysia().use(plugin).get(
	'/callback',
	async ({ query, set, contextId }) => {
		let returnTo = ROUTES.web.dashboard.root;

		if (!query.state) {
			redirectToWeb(set, returnTo, { github: 'error', github_error: 'Missing state' });
			return;
		}

		const state = Github.parseGithubConnectState(query.state);
		if (!state) {
			redirectToWeb(set, returnTo, { github: 'error', github_error: 'Invalid or expired state' });
			return;
		}

		returnTo = state.returnTo;

		if (query.setup_action === 'request') {
			redirectToWeb(set, returnTo, {
				github: 'pending',
				github_message:
					'Access request sent to your GitHub organization admin. Connect again once it is approved.',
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
				github: 'error',
				github_error: 'Not a member of this organization',
			});
			return;
		}

		if (!query.installation_id) {
			redirectToWeb(set, returnTo, {
				github: 'error',
				github_error: 'GitHub connection was cancelled or not completed',
			});
			return;
		}

		const installationId = Number(query.installation_id);
		if (!Number.isInteger(installationId) || installationId <= 0) {
			redirectToWeb(set, returnTo, { github: 'error', github_error: 'Invalid installation ID' });
			return;
		}

		try {
			const account = await Github.getInstallationAccount(installationId);

			if (!account) {
				logger.error('GitHub installation is missing account details', contextId, {
					installationId,
					organizationId: state.organizationId,
				});
				redirectToWeb(set, returnTo, {
					github: 'error',
					github_error: 'Could not read GitHub account details',
				});
				return;
			}

			await GithubInstallations.upsert({
				organizationId: state.organizationId,
				installationId,
				contextId,
			});

			redirectToWeb(set, returnTo, { github: 'connected' });
		} catch (caughtError) {
			logger.error('Failed to connect GitHub installation', contextId, {
				error: caughtError instanceof Error ? caughtError.message : String(caughtError),
				installationId: query.installation_id,
				organizationId: state.organizationId,
				setupAction: query.setup_action,
			});
			redirectToWeb(set, returnTo, { github: 'error', github_error: 'Failed to connect GitHub' });
		}
	},
	{ ...guard, query: reqDTO },
);
