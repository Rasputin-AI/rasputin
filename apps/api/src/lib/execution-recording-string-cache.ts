import { createRedisStringCache } from './redis-string-cache';
import type { StringCache } from './string-cache';

let cache: StringCache | undefined;

export const getExecutionRecordingStringCache = (): StringCache => {
	cache ??= createRedisStringCache();
	return cache;
};
