import { Routes } from 'discord-api-types/v10';
import { getDiscordApplicationId, getDiscordRest } from './init-discord-client';

export const editOriginalInteractionResponse = async (
	interactionToken: string,
	content: string,
): Promise<void> => {
	await getDiscordRest().patch(
		Routes.webhookMessage(getDiscordApplicationId(), interactionToken, '@original'),
		{
			body: { content },
		},
	);
};
