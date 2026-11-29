import type { SlackCallbackResult } from './slack-types';

export const consumeSlackCallbackParams = (url: URL): SlackCallbackResult | null => {
	const slack = url.searchParams.get('slack');
	if (!slack) return null;

	let result: SlackCallbackResult;
	if (slack === 'connected') {
		result = { kind: 'connected' };
	} else {
		result = {
			kind: 'error',
			message: url.searchParams.get('slack_error') ?? 'Failed to connect Slack',
		};
	}

	url.searchParams.delete('slack');
	url.searchParams.delete('slack_error');
	return result;
};
