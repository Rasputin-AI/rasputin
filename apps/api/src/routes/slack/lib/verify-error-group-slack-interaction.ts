import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import type { SlackIntegrationConfig } from '~db/schemas';
import { AlertMessages, ProjectIntegrations } from '~db/services';
import type { SlackBlockAction } from './parse-slack-interaction';

type VerifiedErrorGroupSlackInteraction =
	| { status: 'verified'; errorGroupId: string }
	| { status: 'not_found' }
	| { status: 'channel_mismatch' }
	| { status: 'message_mismatch' };

export const verifyErrorGroupSlackInteraction = async (
	action: Pick<SlackBlockAction, 'channelId' | 'messageId'>,
	errorGroupId: string,
	contextId: string,
): Promise<VerifiedErrorGroupSlackInteraction> => {
	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'project_id'])
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!group) return { status: 'not_found' };

	const [integration, alert] = await Promise.all([
		ProjectIntegrations.getSlackByProjectId(group.project_id, contextId),
		AlertMessages.getErrorAlert(errorGroupId, 'slack', contextId),
	]);

	if (!integration) return { status: 'not_found' };

	const config = integration.config as SlackIntegrationConfig;
	const expectedChannelId = alert?.channel_id ?? config.channel_id;

	if (expectedChannelId !== action.channelId) {
		logger.error('Slack interaction channel mismatch for error group', contextId, {
			errorGroupId,
			expectedChannelId,
			actualChannelId: action.channelId,
		});
		return { status: 'channel_mismatch' };
	}

	if (alert?.message_id && action.messageId && alert.message_id !== action.messageId) {
		logger.error('Slack interaction message mismatch for error group', contextId, {
			errorGroupId,
			expectedMessageId: alert.message_id,
			actualMessageId: action.messageId,
		});
		return { status: 'message_mismatch' };
	}

	return { status: 'verified', errorGroupId };
};
