import Redis, { type RedisOptions } from 'ioredis';
import env from '~env';

export type RedisClients = {
	redis: Redis;
	queueRedis: Redis;
	queueWorkerRedis: Redis;
};

let clients: RedisClients | null = null;
let pingTimer: ReturnType<typeof setInterval> | undefined;

export const initRedisClients = async (): Promise<RedisClients> => {
	if (!clients) {
		const url = env.redis.REDIS_URL;

		if (!url) {
			throw new Error('REDIS_URL is not set');
		}

		const options: RedisOptions = {};
		const flyRedis = env.deploymentMode === 'cloud' && env.ENVIRONMENT === 'prod';
		if (flyRedis) {
			// Fly Upstash is reachable over IPv6 only.
			options.family = 6;
			options.keepAlive = 10_000;
			// Fly's proxy drops the TCP client, then Upstash replies ERR caller gone
			// to the next command. Reconnect and resend instead of throwing.
			options.reconnectOnError = (err) =>
				err.message.includes('ERR caller gone') || err.message.includes('READONLY');
		}

		// Queue.add must fail the HTTP request, not hang, when Fly drops the socket.
		const queueRedis = new Redis(url, {
			...options,
			maxRetriesPerRequest: 2,
			commandTimeout: 5_000,
			enableOfflineQueue: false,
		});

		// BullMQ workers use blocking commands; they cannot time out individual requests.
		const queueWorkerRedis = new Redis(url, {
			...options,
			maxRetriesPerRequest: null,
		});

		if (flyRedis) {
			// The proxy idle-checks Redis commands, not TCP. Ping keeps the socket owned.
			pingTimer = setInterval(() => {
				void queueRedis.ping().catch(() => undefined);
				void queueWorkerRedis.ping().catch(() => undefined);
			}, 10_000);
			pingTimer.unref();
		}

		clients = {
			redis: new Redis(url, options),
			queueRedis,
			queueWorkerRedis,
		};
	}
	return clients;
};

export const closeRedisClients = (): void => {
	if (pingTimer) {
		clearInterval(pingTimer);
		pingTimer = undefined;
	}

	if (!clients) return;

	const { redis, queueRedis, queueWorkerRedis } = clients;
	clients = null;

	redis.disconnect();
	queueRedis.disconnect();
	queueWorkerRedis.disconnect();
};
