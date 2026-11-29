import { createDiscordConnectState } from './lib/create-discord-connect-state';
import { editMessage } from './lib/edit-message';
import { editOriginalInteractionResponse } from './lib/edit-original-interaction-response';
import { getDiscordConnectUrl } from './lib/get-discord-connect-url';
import { getGuild } from './lib/get-guild';
import { getGuildIconUrl } from './lib/get-guild-icon-url';
import { initDiscordClient } from './lib/init-discord-client';
import { leaveGuild } from './lib/leave-guild';
import { parseDiscordConnectState } from './lib/parse-discord-connect-state';
import { respondToInteraction } from './lib/respond-to-interaction';
import { sendMessage } from './lib/send-message';
import { verifyInteractionRequest } from './lib/verify-interaction-request';

export class Discord {
	static init = initDiscordClient;
	static createDiscordConnectState = createDiscordConnectState;
	static parseDiscordConnectState = parseDiscordConnectState;
	static getDiscordConnectUrl = getDiscordConnectUrl;
	static getGuild = getGuild;
	static getGuildIconUrl = getGuildIconUrl;
	static leaveGuild = leaveGuild;
	static sendMessage = sendMessage;
	static editMessage = editMessage;
	static respondToInteraction = respondToInteraction;
	static editOriginalInteractionResponse = editOriginalInteractionResponse;
	static verifyInteractionRequest = verifyInteractionRequest;
}

await Discord.init();
