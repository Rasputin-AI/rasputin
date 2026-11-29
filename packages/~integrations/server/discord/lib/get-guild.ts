import { DiscordAPIError } from '@discordjs/rest';
import type { APIGuild } from 'discord-api-types/v10';
import { Routes } from 'discord-api-types/v10';
import type { DiscordGuild } from './discord-types';
import { getDiscordRest } from './init-discord-client';

const DISCORD_UNKNOWN_GUILD_ERROR_CODE = 10_004;

const isGuild = (value: unknown): value is APIGuild => {
	if (typeof value !== 'object' || value === null) return false;
	return 'id' in value && 'name' in value;
};

/** Returns null only when Discord reports Unknown Guild (10004). */
export const getGuild = async (guildId: string): Promise<DiscordGuild | null> => {
	try {
		const guild = await getDiscordRest().get(Routes.guild(guildId));

		if (!isGuild(guild)) {
			throw new Error('Discord returned an invalid guild response');
		}

		return {
			id: guild.id,
			name: guild.name,
			icon: guild.icon ?? null,
		};
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === DISCORD_UNKNOWN_GUILD_ERROR_CODE) {
			return null;
		}
		throw error;
	}
};
