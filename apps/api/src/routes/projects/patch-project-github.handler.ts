import { GithubProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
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

const { guard, plugin } = userPlugin;
export const patchProjectGithubHandler = new Elysia().use(plugin).patch(
	'/:projectId/github',
	async ({ body, params, session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const project = await db
			.selectFrom(TABLES.Project)
			.selectAll()
			.where('id', '=', params.projectId)
			.where('organization_id', '=', organizationId)
			.executeTakeFirst();

		if (!project) {
			return res.notFound('Project not found');
		}

		const githubRepoFullName = body.github_repo_full_name;

		if (!githubRepoFullName) {
			await ProjectIntegrations.deleteGithubByProjectId(params.projectId, contextId);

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
			projectId: params.projectId,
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
