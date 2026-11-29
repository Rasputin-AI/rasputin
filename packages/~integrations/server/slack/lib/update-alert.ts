import { WebClient } from '@slack/web-api';
import { logger } from '~core/logger';
import { isStaleTokenError, slackPlatformError } from './is-stale-token-error';
import { loadInstallationBotToken } from './load-installation-bot-token';
import type { SlackAlertBlock } from './render-slack-alert';

export const updateAlert = async (input: {
	organizationId: string;
	slackInstallationId: string;
	channelId: string;
	messageId: string;
	contextId: string;
	text?: string;
	blocks?: SlackAlertBlock[];
}): Promise<boolean> => {
	const botToken = await loadInstallationBotToken(input);
	if (!botToken) return false;

	try {
		if (input.blocks) {
			await new WebClient(botToken).chat.update({
				channel: input.channelId,
				ts: input.messageId,
				blocks: input.blocks,
				...(input.text ? { text: input.text } : {}),
			});
		} else if (input.text) {
			await new WebClient(botToken).chat.update({
				channel: input.channelId,
				ts: input.messageId,
				text: input.text,
			});
		} else {
			return false;
		}
		return true;
	} catch (error) {
		if (isStaleTokenError(error)) {
			logger.error('Slack installation token is no longer valid', input.contextId, {
				channelId: input.channelId,
				error: slackPlatformError(error),
			});
			return false;
		}

		throw error;
	}
};
