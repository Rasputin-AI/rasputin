import {
	DiscordProjectIntegrationSchema,
	GithubProjectIntegrationSchema,
	SlackProjectIntegrationSchema,
} from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { ProjectIntegrations } from '~db/services';

const reqDTO = t.Object({
	projectId: t.String(),
});

const resDTO = t.Object({
	githubIntegration: t.Union([GithubProjectIntegrationSchema, t.Null()]),
	discordIntegration: t.Union([DiscordProjectIntegrationSchema, t.Null()]),
	slackIntegration: t.Union([SlackProjectIntegrationSchema, t.Null()]),
});

const { guard, plugin } = userPlugin;
export const getProjectIntegrationsHandler = new Elysia().use(plugin).get(
	'/:projectId/integrations',
	async ({ session, res, params, contextId }) => {
		if (!session.activeOrganizationId) {
			return res.badRequest('No organization selected');
		}

		const { projectId } = params;

		const [githubIntegration, discordRow, slackRow] = await Promise.all([
			ProjectIntegrations.getGithubByProjectId(projectId, contextId),
			ProjectIntegrations.getDiscordByProjectId(projectId, contextId),
			ProjectIntegrations.getSlackByProjectId(projectId, contextId),
		]);

		return res.ok({
			githubIntegration: githubIntegration as GithubProjectIntegrationSchema | null,
			discordIntegration: discordRow as DiscordProjectIntegrationSchema | null,
			slackIntegration: slackRow as SlackProjectIntegrationSchema | null,
		});
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
