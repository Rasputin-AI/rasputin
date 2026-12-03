import { SlackProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectPlugin, res } from '@/plugins';
import { ProjectIntegrations, SlackInstallations } from '~db/services';

const paramsDTO = t.Object({
	projectId: t.String(),
});

const bodyDTO = t.Object({
	channel_id: t.Union([t.String(), t.Null()]),
});

const resDTO = t.Object({
	slackIntegration: t.Union([SlackProjectIntegrationSchema, t.Null()]),
});

const { guard, plugin } = projectPlugin;
export const patchProjectSlackHandler = new Elysia().use(plugin).patch(
	'/:projectId/slack',
	async ({ body, projectId, organizationId, res, contextId }) => {
		if (!body.channel_id) {
			await ProjectIntegrations.deleteSlackByProjectId(projectId, contextId);

			return res.ok({ slackIntegration: null });
		}

		if (!/^[CG][A-Z0-9]+$/.test(body.channel_id)) {
			return res.badRequest('Invalid channel ID');
		}

		const connections = await SlackInstallations.listByOrganizationId(organizationId, contextId);
		const connection = connections[0];

		if (!connection) {
			return res.badRequest('Slack is not connected for this organization');
		}

		const slackIntegration = (await ProjectIntegrations.upsertSlack({
			projectId,
			slackInstallationId: connection.id,
			config: {
				channel_id: body.channel_id,
			},
			contextId,
		})) as SlackProjectIntegrationSchema;

		return res.ok({ slackIntegration });
	},
	{ ...guard, params: paramsDTO, body: bodyDTO, response: res(resDTO) },
);
