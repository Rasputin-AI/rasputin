import { Routes } from 'discord-api-types/v10';
import type { DiscordMessageComponents } from './discord-types';
import { getDiscordRest } from './init-discord-client';

export const editMessage = async (
	channelId: string,
	messageId: string,
	body: { content?: string; components?: DiscordMessageComponents },
): Promise<void> => {
	await getDiscordRest().patch(Routes.channelMessage(channelId, messageId), { body });
};
