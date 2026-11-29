import { type OpenCodeConnection, requestJson } from './request';

export async function abort(this: OpenCodeConnection, sessionId: string) {
	await requestJson<boolean>(this, `/session/${encodeURIComponent(sessionId)}/abort`, {
		method: 'POST',
	});
}
