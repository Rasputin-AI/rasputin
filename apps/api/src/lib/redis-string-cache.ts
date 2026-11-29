import { EXECUTION_RECORDING_CACHE_TIMEOUT_MS } from '~core/constants';
import { redis, runBounded } from '~integrations/server';
import type { StringCache } from './string-cache';

const SET_IF_MATCH = `
local current = redis.call('GET', KEYS[1])
local expected = ARGV[1]
if expected == '' then
	if current ~= false then return 0 end
else
	if current ~= expected then return 0 end
end
redis.call('SET', KEYS[2], ARGV[2], 'PX', tonumber(ARGV[3]))
return 1
`;

// pipeline.exec() resolves even when individual commands return errors.
const pipelineSucceeded = (results: Array<[Error | null, unknown]> | null) => {
	if (!results) return false;
	return results.every((result) => result[0] == null);
};

export const createRedisStringCache = (
	timeoutMs = EXECUTION_RECORDING_CACHE_TIMEOUT_MS,
): StringCache => ({
	async get(key) {
		const value = await runBounded(() => redis.get(key), timeoutMs);

		if (value === undefined) return undefined;
		return value;
	},
	async mget(keys) {
		if (keys.length === 0) return [];
		const values = await runBounded(() => redis.mget(...keys), timeoutMs);
		if (values === undefined) return undefined;
		return values;
	},
	async set(key, value, ttlMs) {
		const written = await runBounded(() => redis.set(key, value, 'PX', ttlMs), timeoutMs);

		return written !== undefined;
	},
	async setIfAbsent(key, value, ttlMs) {
		const written = await runBounded(() => redis.set(key, value, 'PX', ttlMs, 'NX'), timeoutMs);

		if (written === undefined) return undefined;
		return written === 'OK';
	},
	async setIfMatch(watchKey, expected, key, value, ttlMs) {
		const written = await runBounded(
			() => redis.eval(SET_IF_MATCH, 2, watchKey, key, expected ?? '', value, String(ttlMs)),
			timeoutMs,
		);
		if (written === undefined) return undefined;
		return written === 1;
	},
	async setMany(entries) {
		if (entries.length === 0) return true;
		const written = await runBounded(async () => {
			const pipeline = redis.pipeline();
			for (const entry of entries) pipeline.set(entry.key, entry.value, 'PX', entry.ttlMs);
			const results = await pipeline.exec();
			return pipelineSucceeded(results);
		}, timeoutMs);
		return written === true;
	},
	async del(keys) {
		if (keys.length === 0) return true;
		const deleted = await runBounded(() => redis.del(...keys), timeoutMs);
		return deleted !== undefined;
	},
	async sadd(key, members, ttlMs) {
		const written = await runBounded(async () => {
			const pipeline = redis.pipeline();
			if (members.length > 0) pipeline.sadd(key, ...members);

			pipeline.pexpire(key, ttlMs);
			const results = await pipeline.exec();
			return pipelineSucceeded(results);
		}, timeoutMs);

		return written === true;
	},
	async smembers(key) {
		return runBounded(() => redis.smembers(key), timeoutMs);
	},
});
