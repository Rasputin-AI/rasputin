import { closeRedisClients, initRedisClients } from './lib/init-redis-clients';

export class RedisClient {
	static init = initRedisClients;
}

const { queueRedis, queueWorkerRedis, redis } = await RedisClient.init();

export { closeRedisClients, queueRedis, queueWorkerRedis, redis };
