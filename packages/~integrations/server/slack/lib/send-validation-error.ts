import { SLACK_ALERT_CHANNELS } from '~core/constants';
import { formatSlackAlert } from './format-slack-alert';
import { sendToInternalChannel } from './send-to-internal-channel';

export const sendValidationError = async (details: unknown, contextId: string): Promise<void> => {
	await sendToInternalChannel(
		SLACK_ALERT_CHANNELS.VALIDATION_ERROR_CHANNEL_ID,
		formatSlackAlert('*Validation error*', details),
		contextId,
	);
};
