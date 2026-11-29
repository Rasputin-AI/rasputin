export type StringCache = {
	get(key: string): Promise<string | null | undefined>;
	mget(keys: string[]): Promise<Array<string | null> | undefined>;
	set(key: string, value: string, ttlMs: number): Promise<boolean>;
	setIfAbsent(key: string, value: string, ttlMs: number): Promise<boolean | undefined>;
	setIfMatch(
		watchKey: string,
		expected: string | null,
		key: string,
		value: string,
		ttlMs: number,
	): Promise<boolean | undefined>;
	setMany(entries: Array<{ key: string; value: string; ttlMs: number }>): Promise<boolean>;
	del(keys: string[]): Promise<boolean>;
	sadd(key: string, members: string[], ttlMs: number): Promise<boolean>;
	smembers(key: string): Promise<string[] | undefined>;
};
