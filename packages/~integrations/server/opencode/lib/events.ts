import { type EventSourceMessage, EventSourceParserStream } from 'eventsource-parser/stream';
import { isRecord } from '~utils/is-record';
import { type OpenCodeConnection, request } from './request';
import type { OpenCodeEvent } from './types';

export async function events(
	this: OpenCodeConnection,
	sessionId: string,
	signal: AbortSignal,
): Promise<ReadableStream<OpenCodeEvent>> {
	const connection = new AbortController();
	const timer = setTimeout(() => connection.abort(), 15_000);

	let response: Response;
	try {
		response = await request(this, '/event', {
			signal: AbortSignal.any([signal, connection.signal]),
		});
	} finally {
		clearTimeout(timer);
	}

	if (!response.body) throw new Error('OpenCode returned an empty event stream');

	const parsed = response.body
		.pipeThrough(new TextDecoderStream())
		.pipeThrough(new EventSourceParserStream())
		.pipeThrough(
			new TransformStream<EventSourceMessage, OpenCodeEvent>({
				transform({ data }, controller) {
					const event: unknown = JSON.parse(data);

					if (!isRecord(event) || typeof event.type !== 'string' || !isRecord(event.properties)) {
						return;
					}

					const { type, properties } = event;
					const info = isRecord(properties.info) ? properties.info : {};
					const part = isRecord(properties.part) ? properties.part : {};

					if (
						type === 'server.connected' ||
						type === 'server.heartbeat' ||
						properties.sessionID === sessionId ||
						info.sessionID === sessionId ||
						part.sessionID === sessionId ||
						(type.startsWith('session.') && info.id === sessionId)
					) {
						controller.enqueue({ type, properties });
					}
				},
			}),
		);

	const reader = parsed.getReader();

	return new ReadableStream<OpenCodeEvent>({
		async pull(controller) {
			try {
				const { done, value } = await reader.read();

				if (done) controller.close();
				else controller.enqueue(value);
			} catch (error) {
				connection.abort();
				throw error;
			}
		},
		cancel() {
			connection.abort();
			return reader.cancel();
		},
	});
}
