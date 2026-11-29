import { type OpenCodeConnection, requestJson } from './request';
import type { OpenCodeMessage } from './types';

export async function getMessage(this: OpenCodeConnection, sessionId: string, messageId: string) {
	const path = `/session/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`;
	try {
		return await requestJson<OpenCodeMessage>(this, path);
	} catch (error) {
		if (error instanceof Error && error.message.endsWith('HTTP 404')) return null;
		throw error;
	}
}
