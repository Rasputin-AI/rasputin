import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { SlackIntegrationConfig } from '../../../schemas';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const upsertSlackProjectIntegration = async (input: {
	projectId: string;
	slackInstallationId: string;
	config: SlackIntegrationConfig;
	contextId: string;
}): Promise<ProjectIntegrationsRow> => {
	logger.info('Upserting Slack project integration', input.contextId, {
		projectId: input.projectId,
		slackInstallationId: input.slackInstallationId,
		channelId: input.config.channel_id,
	});

	const row = await db
		.insertInto(TABLES.ProjectIntegration)
		.values({
			project_id: input.projectId,
			kind: 'slack',
			slack_installation_id: input.slackInstallationId,
			config: {
				channel_id: input.config.channel_id,
			},
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'kind']).doUpdateSet({
				slack_installation_id: input.slackInstallationId,
				config: {
					channel_id: input.config.channel_id,
				},
				updated_at: new Date(),
			}),
		)
		.returningAll()
		.executeTakeFirstOrThrow();

	return row;
};
