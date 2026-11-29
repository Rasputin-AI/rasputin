import { Elysia } from 'elysia';
import { deleteDiscordConnectionHandler } from './delete-discord-connection.handler';
import { discordCallbackHandler } from './discord-callback.handler';
import { getDiscordConnectUrlHandler } from './get-discord-connect-url.handler';
import { getDiscordStatusHandler } from './get-discord-status.handler';
import { postDiscordInteractionsHandler } from './post-discord-interactions.handler';

export const discordRoute = new Elysia().group('/discord', (group) =>
	group
		.use(postDiscordInteractionsHandler)
		.use(getDiscordStatusHandler)
		.use(getDiscordConnectUrlHandler)
		.use(deleteDiscordConnectionHandler)
		.use(discordCallbackHandler),
);
