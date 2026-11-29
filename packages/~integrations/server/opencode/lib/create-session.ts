import { type OpenCodeConnection, requestJson } from './request';

type OpenCodeSession = { id: string; title: string; directory: string };

export async function createSession(this: OpenCodeConnection, title: string) {
	const session = await requestJson<OpenCodeSession>(this, '/session', {
		method: 'POST',
		body: JSON.stringify({ title }),
		signal: AbortSignal.timeout(60_000),
	});

	if (!session.id) throw new Error('OpenCode returned a session without an ID');

	return session;
}
