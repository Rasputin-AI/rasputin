import { REST } from '@discordjs/rest';
import env from '~env';

let stateSecret: string | undefined;
let applicationId: string | undefined;
let rest: REST | undefined;

export const initDiscordClient = async (): Promise<void> => {
	if (!env.features.discord) return;

	const appId = env.discord.APPLICATION_ID;
	const publicKey = env.discord.PUBLIC_KEY;
	const secret = env.discord.STATE_SECRET;
	const botToken = env.discord.BOT_TOKEN;

	if (!secret) throw new Error('DISCORD_STATE_SECRET is not set');
	if (!appId) throw new Error('DISCORD_APPLICATION_ID is not set');
	if (!publicKey) throw new Error('DISCORD_PUBLIC_KEY is not set');
	if (!botToken) throw new Error('DISCORD_BOT_TOKEN is not set');

	stateSecret = secret;
	applicationId = appId;
	rest = new REST({ version: '10' }).setToken(botToken);
};

export const getDiscordStateSecret = (): string => {
	if (!stateSecret) throw new Error('Discord is not initialized');
	return stateSecret;
};

export const getDiscordApplicationId = (): string => {
	if (!applicationId) throw new Error('Discord is not initialized');
	return applicationId;
};

export const getDiscordRest = (): REST => {
	if (!rest) throw new Error('Discord is not initialized');
	return rest;
};
