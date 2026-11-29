import { Routes } from 'discord-api-types/v10';
import { logger } from '~core/logger';
import type { DiscordMessageComponents } from './discord-types';
import { getDiscordRest } from './init-discord-client';

export const sendMessage = async (
	channelId: string,
	content: string,
	contextId: string,
	options?: { replyToMessageId?: string; components?: DiscordMessageComponents },
): Promise<string> => {
	const body: {
		content: string;
		message_reference?: { message_id: string };
		components?: DiscordMessageComponents;
	} = { content };

	if (options?.replyToMessageId) {
		logger.debug('Sending message with reply to message', contextId, {
			channelId,
			messageId: options.replyToMessageId,
		});
		body.message_reference = { message_id: options.replyToMessageId };
	}

	if (options?.components) {
		logger.debug('Sending message with components', contextId, {
			channelId,
			components: options.components,
		});
		body.components = options.components;
	}

	const message = await getDiscordRest().post(Routes.channelMessages(channelId), {
		body,
	});

	if (typeof message !== 'object' || message === null || !('id' in message)) {
		logger.error('Discord sendMessage returned an unexpected response', contextId, {
			channelId,
			message,
		});
		throw new Error('Discord sendMessage returned an unexpected response');
	}

	logger.debug('Sent discord message', contextId, { channelId, messageId: message.id });

	return String(message.id);
};
