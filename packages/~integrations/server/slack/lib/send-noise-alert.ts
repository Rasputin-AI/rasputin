import { SLACK_ALERT_CHANNELS } from '~core/constants';
import { formatSlackAlert } from './format-slack-alert';
import { sendToInternalChannel } from './send-to-internal-channel';

export const sendNoiseAlert = async (
	input: {
		organizationId: string;
		errorGroupId: string;
		headline: string | null;
	},
	contextId: string,
): Promise<void> => {
	await sendToInternalChannel(
		SLACK_ALERT_CHANNELS.NOISE_ALERTS_CHANNEL_ID,
		formatSlackAlert('*Error group marked as noise*', input),
		contextId,
	);
};
