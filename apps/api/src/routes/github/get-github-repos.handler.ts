import { GithubInstallationRepo } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { GithubInstallations } from '~db/services';
import { Github } from '~integrations/server';

const resDTO = t.Object({
	repos: t.Array(GithubInstallationRepo),
});

const { guard, plugin } = userPlugin;
export const getGithubReposHandler = new Elysia().use(plugin).get(
	'/repos',
	async ({ session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const installations = await GithubInstallations.listByOrganizationId(organizationId, contextId);
		if (installations.length === 0) {
			return res.badRequest('GitHub is not connected');
		}

		const results = await Promise.allSettled(
			installations.map(async (installation) => {
				const installationId = Number(installation.installation_id);
				const repositories = await Github.listInstallationRepos(installationId);

				return repositories.map((repo) => ({
					github_installation_id: installation.id,
					account_login: repo.owner.login,
					full_name: repo.full_name,
					default_branch: repo.default_branch ?? null,
				}));
			}),
		);

		const repos = results.flatMap((result, index) => {
			if (result.status === 'fulfilled') {
				return result.value;
			}

			const installation = installations[index];
			logger.error('Failed to list repositories for GitHub installation', contextId, {
				githubInstallationId: installation?.id,
				installationId: installation?.installation_id,
				error: result.reason instanceof Error ? result.reason.message : String(result.reason),
			});

			return [];
		});

		repos.sort((left, right) => left.full_name.localeCompare(right.full_name));

		return res.ok({ repos });
	},
	{ ...guard, response: res(resDTO) },
);
