import { type OpenCodeConnection, request } from './request';

export async function prompt(
	this: OpenCodeConnection,
	sessionId: string,
	text: string,
	model?: { providerID: string; modelID: string },
	messageId?: string,
) {
	await request(this, `/session/${encodeURIComponent(sessionId)}/prompt_async`, {
		method: 'POST',
		body: JSON.stringify({
			agent: 'build',
			model,
			messageID: messageId,
			parts: [{ type: 'text', text }],
		}),
	});
}
