import { EXECUTION_RECORDING_CACHE_TIMEOUT_MS } from '~core/constants';
import type { ExecutionRecordingLiveEvent } from '~core/data-types';
import { parseExecutionRecordingLiveEvent } from '~core/lib/parse-execution-recording-live-event';
import { logger } from '~core/logger';
import { redis, runBounded } from '~integrations/server';

// Fly and nginx close idle SSE sockets; comment frames keep the HTTP connection owned.
const SSE_HEARTBEAT_MS = 15_000;
// Fly idle-checks Redis commands, not TCP. Ping keeps the subscriber socket owned.
const REDIS_SUBSCRIBER_PING_MS = 10_000;

const encoder = new TextEncoder();

const liveChannel = (projectId: string) => `exec-rec:live:${encodeURIComponent(projectId)}`;

export const publishExecutionRecordingCaptured = async (
	projectId: string,
	event: ExecutionRecordingLiveEvent,
) => {
	const published = await runBounded(
		() => redis.publish(liveChannel(projectId), JSON.stringify(event)),
		EXECUTION_RECORDING_CACHE_TIMEOUT_MS,
	);

	if (published === undefined) {
		logger.warning('Failed to publish execution recording live event', undefined, { projectId });
	}
};

export const streamExecutionRecordingLive = (projectId: string, signal: AbortSignal): Response => {
	const channel = liveChannel(projectId);
	const cleanup = { run: () => {} };

	const body = new ReadableStream<Uint8Array>({
		start(controller) {
			if (signal.aborted) {
				controller.close();
				return;
			}

			const subscriber = redis.duplicate();
			let stopped = false;
			let ping: ReturnType<typeof setInterval> | undefined;
			let heartbeat: ReturnType<typeof setInterval> | undefined;

			const stop = () => {
				if (stopped) return;
				stopped = true;

				if (ping) clearInterval(ping);
				if (heartbeat) clearInterval(heartbeat);

				signal.removeEventListener('abort', stop);
				subscriber.removeAllListeners();
				void subscriber.quit().catch(() => subscriber.disconnect());

				try {
					controller.close();
				} catch {
					return;
				}
			};

			cleanup.run = stop;
			signal.addEventListener('abort', stop);

			ping = setInterval(() => {
				void subscriber.ping().catch(() => undefined);
			}, REDIS_SUBSCRIBER_PING_MS);

			heartbeat = setInterval(() => {
				try {
					controller.enqueue(encoder.encode(': ping\n\n'));
				} catch {
					stop();
				}
			}, SSE_HEARTBEAT_MS);

			subscriber.on('message', (_channel, message) => {
				const event = parseExecutionRecordingLiveEvent(message);
				if (!event) return;
				try {
					controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
				} catch {
					stop();
				}
			});

			void subscriber.subscribe(channel).catch(stop);
		},
		cancel() {
			cleanup.run();
		},
	});

	return new Response(body, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			Connection: 'keep-alive',
			'X-Accel-Buffering': 'no',
		},
	});
};
