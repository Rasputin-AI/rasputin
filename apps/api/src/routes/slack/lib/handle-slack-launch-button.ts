import { runLaunchInvestigation } from '@/lib/investigation-actions';
import { logger } from '~core/logger';
import type { SlackBlockAction } from './parse-slack-interaction';
import { postSlackFollowUp } from './respond-to-slack-interaction';

export const handleSlackLaunchButton = async (
	action: SlackBlockAction,
	errorGroupId: string,
	contextId: string,
): Promise<void> => {
	try {
		const { message } = await runLaunchInvestigation(errorGroupId, contextId);
		await postSlackFollowUp(action.responseUrl, message, contextId);
	} catch (error) {
		logger.error('Failed to launch investigation from Slack', contextId, {
			errorGroupId,
			error,
		});
		await postSlackFollowUp(action.responseUrl, 'Failed to launch investigation.', contextId);
	}
};
