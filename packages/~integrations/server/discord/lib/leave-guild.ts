import { Routes } from 'discord-api-types/v10';
import { getDiscordRest } from './init-discord-client';

export const leaveGuild = async (guildId: string): Promise<void> => {
	await getDiscordRest().delete(Routes.userGuild(guildId));
};
