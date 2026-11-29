import { createSlackConnectState } from './lib/create-slack-connect-state';
import { exchangeOAuthCode } from './lib/exchange-oauth-code';
import { getSlackConnectUrl } from './lib/get-slack-connect-url';
import { initSlack } from './lib/init-slack';
import { parseSlackConnectState } from './lib/parse-slack-connect-state';
import { revokeBotToken } from './lib/revoke-bot-token';
import { sendAlert } from './lib/send-alert';
import { sendError } from './lib/send-error';
import { sendNoiseAlert } from './lib/send-noise-alert';
import { sendToInternalChannel } from './lib/send-to-internal-channel';
import { sendValidationError } from './lib/send-validation-error';
import { updateAlert } from './lib/update-alert';
import { verifyRequestSignature } from './lib/verify-request-signature';

export class Slack {
	static init = initSlack;
	static sendToInternalChannel = sendToInternalChannel;
	static sendNoiseAlert = sendNoiseAlert;
	static sendValidationError = sendValidationError;
	static sendError = sendError;
	static sendAlert = sendAlert;
	static updateAlert = updateAlert;
	static createSlackConnectState = createSlackConnectState;
	static parseSlackConnectState = parseSlackConnectState;
	static getSlackConnectUrl = getSlackConnectUrl;
	static exchangeOAuthCode = exchangeOAuthCode;
	static revokeBotToken = revokeBotToken;
	static verifyRequestSignature = verifyRequestSignature;
}

await Slack.init();
