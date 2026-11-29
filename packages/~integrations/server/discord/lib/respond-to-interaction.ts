import type { RESTPostAPIInteractionCallbackJSONBody } from 'discord-api-types/v10';
import { Routes } from 'discord-api-types/v10';
import { getDiscordRest } from './init-discord-client';

export const respondToInteraction = async (
	interactionId: string,
	interactionToken: string,
	response: RESTPostAPIInteractionCallbackJSONBody,
): Promise<void> => {
	await getDiscordRest().post(Routes.interactionCallback(interactionId, interactionToken), {
		body: response,
	});
};
