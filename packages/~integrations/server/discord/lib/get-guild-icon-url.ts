import { CDNRoutes, ImageFormat } from 'discord-api-types/v10';

const DISCORD_CDN_ORIGIN = 'https://cdn.discordapp.com';

export const getGuildIconUrl = (guildId: string, iconHash: string | null): string | null => {
	if (!iconHash) return null;
	const format = iconHash.startsWith('a_') ? ImageFormat.GIF : ImageFormat.PNG;
	return `${DISCORD_CDN_ORIGIN}${CDNRoutes.guildIcon(guildId, iconHash, format)}`;
};
