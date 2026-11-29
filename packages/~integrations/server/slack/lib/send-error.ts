import { SLACK_ALERT_CHANNELS } from '~core/constants';
import { formatSlackAlert } from './format-slack-alert';
import { sendToInternalChannel } from './send-to-internal-channel';

export const sendError = async (details: unknown, contextId: string): Promise<void> => {
	await sendToInternalChannel(
		SLACK_ALERT_CHANNELS.GENERAL_ERROR_CHANNEL_ID,
		formatSlackAlert('*Application error*', details),
		contextId,
	);
};
