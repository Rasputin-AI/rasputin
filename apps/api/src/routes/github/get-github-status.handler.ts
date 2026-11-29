import { GithubAccountType } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { GithubInstallations } from '~db/services';
import { Github } from '~integrations/server';

const GithubInstallationSummary = t.Object({
	id: t.String(),
	account_login: t.String(),
	account_type: GithubAccountType,
	avatar_url: t.Union([t.String(), t.Null()]),
});

const resDTO = t.Object({
	connected: t.Boolean(),
	installations: t.Array(GithubInstallationSummary),
});

const { guard, plugin } = userPlugin;
export const getGithubStatusHandler = new Elysia().use(plugin).get(
	'/status',
	async ({ session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const rows = await GithubInstallations.listByOrganizationId(organizationId, contextId);
		const installations = [];

		for (const row of rows) {
			try {
				const account = await Github.getInstallationAccount(Number(row.installation_id));
				if (!account) {
					logger.error('GitHub installation is missing account details', contextId, {
						githubInstallationId: row.id,
						installationId: row.installation_id,
					});
					continue;
				}

				installations.push({
					id: row.id,
					account_login: account.accountLogin,
					account_type: account.accountType,
					avatar_url: account.avatarUrl,
				});
			} catch (error) {
				logger.error('Failed to fetch GitHub installation', contextId, {
					githubInstallationId: row.id,
					installationId: row.installation_id,
					error: error instanceof Error ? error.message : String(error),
				});
			}
		}

		return res.ok({
			connected: installations.length > 0,
			installations,
		});
	},
	{ ...guard, response: res(resDTO) },
);
