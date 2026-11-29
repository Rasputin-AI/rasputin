import { SLACK_ALERT_CHANNELS } from '~core/constants';
import { logger } from '~core/logger';
import env from '~env';
import { getSlackClient } from './init-slack-client';
import { truncateSlackMessage } from './truncate-slack-message';

const alertChannelId = (productionChannelId: string): string => {
	return env.ENVIRONMENT === 'dev'
		? SLACK_ALERT_CHANNELS.ALERTS_DEV_CHANNEL_ID
		: productionChannelId;
};

export const sendToInternalChannel = async (
	channelId: string,
	text: string,
	contextId: string,
	threadTs?: string,
): Promise<string | null> => {
	if (!env.features.internalSlack) return null;

	try {
		const response = await getSlackClient().chat.postMessage({
			channel: alertChannelId(channelId),
			text: truncateSlackMessage(text),
			thread_ts: threadTs,
		});

		return response.ts ?? null;
	} catch (error) {
		logger.error('Failed to send Slack message', contextId, { channelId, error });
		return null;
	}
};
