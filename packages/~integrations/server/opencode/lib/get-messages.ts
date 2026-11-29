import { type OpenCodeConnection, requestJson } from './request';
import type { OpenCodeMessage } from './types';

export async function getMessages(this: OpenCodeConnection, sessionId: string) {
	return requestJson<OpenCodeMessage[]>(this, `/session/${encodeURIComponent(sessionId)}/message`);
}
