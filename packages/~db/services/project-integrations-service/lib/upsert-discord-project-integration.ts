import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { DiscordIntegrationConfig } from '../../../schemas';
import type { ProjectIntegrationsRow } from './project-integration-service-types';

export const upsertDiscordProjectIntegration = async (input: {
	projectId: string;
	guildId: string;
	config: DiscordIntegrationConfig;
	contextId: string;
}): Promise<ProjectIntegrationsRow> => {
	logger.info('Upserting Discord project integration', input.contextId, {
		projectId: input.projectId,
		guildId: input.guildId,
		channelId: input.config.channel_id,
	});

	const row = await db
		.insertInto(TABLES.ProjectIntegration)
		.values({
			project_id: input.projectId,
			kind: 'discord',
			guild_id: input.guildId,
			config: {
				channel_id: input.config.channel_id,
			},
		})
		.onConflict((oc) =>
			oc.columns(['project_id', 'kind']).doUpdateSet({
				guild_id: input.guildId,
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
