import { GithubProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { GithubInstallations, ProjectIntegrations } from '~db/services';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const bodyDTO = t.Object({
	github_installation_id: t.Union([t.String(), t.Null()]),
	github_repo_full_name: t.Union([t.String(), t.Null()]),
});

const resDTO = t.Object({
	githubIntegration: t.Union([GithubProjectIntegrationSchema, t.Null()]),
});

const { guard, plugin } = projectPlugin;
export const patchProjectGithubHandler = new Elysia().use(plugin).patch(
	'/:projectId/github',
	async ({ body, projectId, organizationId, res, contextId }) => {
		const githubRepoFullName = body.github_repo_full_name;

		if (!githubRepoFullName) {
			await ProjectIntegrations.deleteGithubByProjectId(projectId, contextId);

			return res.ok({ githubIntegration: null });
		}

		if (!body.github_installation_id) {
			return res.badRequest('github_installation_id is required when linking a repository');
		}

		const installation = await GithubInstallations.getById(
			body.github_installation_id,
			organizationId,
			contextId,
		);

		if (!installation) {
			return res.badRequest('GitHub installation not found');
		}

		const githubIntegration = await ProjectIntegrations.upsertGithub({
			projectId,
			githubInstallationId: installation.id,
			config: {
				repo_full_name: githubRepoFullName,
			},
			contextId,
		});

		return res.ok({ githubIntegration: githubIntegration as GithubProjectIntegrationSchema });
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
