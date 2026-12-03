import { OrgIntegrationsSummary } from '@schemas';
import { Elysia } from 'elysia';
import { organizationPlugin, res } from '@/plugins';
import { DiscordGuildConnections, GithubInstallations, SlackInstallations } from '~db/services';

const resDTO = OrgIntegrationsSummary;

const { guard, plugin } = organizationPlugin;
export const integrationsSummaryHandler = new Elysia().use(plugin).get(
	'/integrationsSummary',
	async ({ organizationId, res, contextId }) => {
		const [githubInstallations, discordConnections, slackInstallations] = await Promise.all([
			GithubInstallations.listByOrganizationId(organizationId, contextId),
			DiscordGuildConnections.listByOrganizationId(organizationId, contextId),
			SlackInstallations.listByOrganizationId(organizationId, contextId),
		]);

		return res.ok({
			github: {
				connected: githubInstallations.length > 0,
				count: githubInstallations.length,
			},
			discord: {
				connected: discordConnections.length > 0,
				count: discordConnections.length,
			},
			slack: {
				connected: slackInstallations.length > 0,
				count: slackInstallations.length,
			},
		});
	},
	{ ...guard, response: res(resDTO) },
);
