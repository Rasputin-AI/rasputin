import type { APIMessageComponentInteraction } from 'discord-api-types/v10';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import type { DiscordIntegrationConfig } from '~db/schemas';
import { AlertMessages, ProjectIntegrations } from '~db/services';

type VerifiedErrorGroupDiscordInteraction =
	| { status: 'verified'; errorGroupId: string }
	| { status: 'not_found' }
	| { status: 'channel_mismatch' }
	| { status: 'message_mismatch' };

export const verifyErrorGroupDiscordInteraction = async (
	interaction: APIMessageComponentInteraction,
	errorGroupId: string,
	contextId: string,
): Promise<VerifiedErrorGroupDiscordInteraction> => {
	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'project_id'])
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!group) return { status: 'not_found' };

	const [integration, alert] = await Promise.all([
		ProjectIntegrations.getDiscordByProjectId(group.project_id, contextId),
		AlertMessages.getErrorAlert(errorGroupId, 'discord', contextId),
	]);

	if (!integration) return { status: 'not_found' };

	const config = integration.config as DiscordIntegrationConfig;
	const expectedChannelId = alert?.channel_id ?? config.channel_id;

	if (expectedChannelId !== interaction.channel.id) {
		logger.error('Discord interaction channel mismatch for error group', contextId, {
			errorGroupId,
			expectedChannelId,
			actualChannelId: interaction.channel.id,
		});
		return { status: 'channel_mismatch' };
	}

	if (alert?.message_id && interaction.message?.id && alert.message_id !== interaction.message.id) {
		logger.error('Discord interaction message mismatch for error group', contextId, {
			errorGroupId,
			expectedMessageId: alert.message_id,
			actualMessageId: interaction.message.id,
		});
		return { status: 'message_mismatch' };
	}

	return { status: 'verified', errorGroupId };
};
