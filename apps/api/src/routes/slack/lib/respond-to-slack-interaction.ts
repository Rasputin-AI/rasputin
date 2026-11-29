import { logger } from '~core/logger';

export const slackEphemeralResponse = (text: string): Response => {
	return new Response(JSON.stringify({ response_type: 'ephemeral', text }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
};

export const postSlackFollowUp = async (
	responseUrl: string,
	text: string,
	contextId: string,
): Promise<void> => {
	try {
		await fetch(responseUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				replace_original: false,
				response_type: 'ephemeral',
				text,
			}),
		});
	} catch (error) {
		logger.error('Failed to post Slack interaction follow-up', contextId, { error });
	}
};
