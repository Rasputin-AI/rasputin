import { consumeDiscordCallbackParams } from '$lib/shared/discord';
import { consumeGithubCallbackParams } from '$lib/shared/github';
import { consumeSlackCallbackParams } from '$lib/shared/slack';
import { toasts } from '~ui/lib/toasts';
import { consumeToolkitCallbackParams } from './consume-toolkit-callback-params';

export const handleOrganizationIntegrationCallback = (
	url: URL,
): { cleanUrl: string; connected: boolean } | null => {
	const github = consumeGithubCallbackParams(url);
	const discord = consumeDiscordCallbackParams(url);
	const slack = consumeSlackCallbackParams(url);
	const toolkit = consumeToolkitCallbackParams(url);

	if (!github && !discord && !slack && !toolkit) return null;

	let connected = false;

	if (github) {
		if (github.kind === 'connected') {
			toasts.success('GitHub connected');
			connected = true;
		} else if (github.kind === 'pending') {
			toasts.success(github.message);
		} else {
			toasts.error(github.message);
		}
	}

	if (discord) {
		if (discord.kind === 'connected') {
			toasts.success('Discord connected');
			connected = true;
		} else {
			toasts.error(discord.message);
		}
	}

	if (slack) {
		if (slack.kind === 'connected') {
			toasts.success('Slack connected');
			connected = true;
		} else {
			toasts.error(slack.message);
		}
	}

	if (toolkit) {
		if (toolkit.kind === 'connected') {
			toasts.success('Investigation tool connected');
			connected = true;
		} else {
			toasts.error(toolkit.message);
		}
	}

	return { cleanUrl: `${url.pathname}${url.search}`, connected };
};
