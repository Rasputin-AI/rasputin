import { WebClient } from '@slack/web-api';
import { logger } from '~core/logger';
import { AlertMessages } from '~db/services';
import { isStaleTokenError, slackPlatformError } from './is-stale-token-error';
import { loadInstallationBotToken } from './load-installation-bot-token';
import { type SlackAlertBlock, slackSectionText } from './render-slack-alert';

type PersistErrorAlert = {
	kind: 'error_alert';
	errorGroupId: string;
};

type PersistInvestigationResult = {
	kind: 'investigation_result';
	errorGroupId: string;
	investigationId: string;
	parentMessageId?: string | null;
};

export const sendAlert = async (input: {
	organizationId: string;
	projectId: string;
	slackInstallationId: string;
	channelId: string;
	text: string;
	contextId: string;
	blocks?: SlackAlertBlock[];
	threadTs?: string;
	persist?: PersistErrorAlert | PersistInvestigationResult;
}): Promise<string | null> => {
	const botToken = await loadInstallationBotToken(input);
	if (!botToken) return null;

	let messageId: string | null;

	try {
		const result = await new WebClient(botToken).chat.postMessage({
			channel: input.channelId,
			text: input.text,
			unfurl_links: false,
			...(input.blocks ? { blocks: input.blocks } : {}),
			...(input.threadTs ? { thread_ts: input.threadTs } : {}),
		});

		if (!result.ts) {
			logger.error('Slack sendAlert returned no timestamp', input.contextId, {
				channelId: input.channelId,
			});
			return null;
		}

		messageId = result.ts;
	} catch (error) {
		if (isStaleTokenError(error)) {
			logger.error('Slack installation token is no longer valid', input.contextId, {
				channelId: input.channelId,
				error: slackPlatformError(error),
			});
			return null;
		}

		throw error;
	}

	const persistBody = slackSectionText(input.blocks, input.text);

	if (input.persist?.kind === 'error_alert') {
		await AlertMessages.upsertErrorAlert({
			organizationId: input.organizationId,
			projectId: input.projectId,
			provider: 'slack',
			errorGroupId: input.persist.errorGroupId,
			channelId: input.channelId,
			messageId,
			body: persistBody,
			contextId: input.contextId,
		});
	} else if (input.persist?.kind === 'investigation_result') {
		await AlertMessages.upsertInvestigationResult({
			organizationId: input.organizationId,
			projectId: input.projectId,
			provider: 'slack',
			errorGroupId: input.persist.errorGroupId,
			investigationId: input.persist.investigationId,
			channelId: input.channelId,
			messageId,
			parentMessageId: input.persist.parentMessageId ?? null,
			body: persistBody,
			contextId: input.contextId,
		});
	}

	return messageId;
};
