import { SlackProjectIntegrationSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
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

const { guard, plugin } = userPlugin;
export const patchProjectSlackHandler = new Elysia().use(plugin).patch(
	'/:projectId/slack',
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

		if (!body.channel_id) {
			await ProjectIntegrations.deleteSlackByProjectId(params.projectId, contextId);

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
			projectId: params.projectId,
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
