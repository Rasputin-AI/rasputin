import type { StringCache } from '../string-cache';

type MemoryEntry =
	| { kind: 'string'; value: string; expiresAt: number }
	| { kind: 'set'; members: Set<string>; expiresAt: number };

const isLive = (entry: MemoryEntry | undefined, now: number): entry is MemoryEntry => {
	return entry !== undefined && entry.expiresAt > now;
};

export const createMemoryStringCache = (): StringCache => {
	const entries = new Map<string, MemoryEntry>();

	const readString = (key: string): string | null => {
		const now = Date.now();
		const entry = entries.get(key);
		if (!isLive(entry, now) || entry.kind !== 'string') {
			if (entry && entry.expiresAt <= now) entries.delete(key);
			return null;
		}
		return entry.value;
	};

	return {
		async get(key) {
			return readString(key);
		},
		async mget(keys) {
			return keys.map(readString);
		},
		async set(key, value, ttlMs) {
			entries.set(key, { kind: 'string', value, expiresAt: Date.now() + ttlMs });
			return true;
		},
		async setIfAbsent(key, value, ttlMs) {
			const now = Date.now();
			const entry = entries.get(key);
			if (isLive(entry, now)) return false;
			entries.set(key, { kind: 'string', value, expiresAt: now + ttlMs });
			return true;
		},
		async setIfMatch(watchKey, expected, key, value, ttlMs) {
			const current = readString(watchKey);
			if (current !== expected) return false;
			entries.set(key, { kind: 'string', value, expiresAt: Date.now() + ttlMs });
			return true;
		},
		async setMany(entriesToSet) {
			for (const entry of entriesToSet) {
				entries.set(entry.key, {
					kind: 'string',
					value: entry.value,
					expiresAt: Date.now() + entry.ttlMs,
				});
			}
			return true;
		},
		async del(keys) {
			for (const key of keys) entries.delete(key);
			return true;
		},
		async sadd(key, members, ttlMs) {
			const now = Date.now();
			const entry = entries.get(key);
			const live = isLive(entry, now) && entry.kind === 'set' ? entry : undefined;
			const next = live?.members ?? new Set<string>();
			for (const member of members) next.add(member);
			entries.set(key, { kind: 'set', members: next, expiresAt: now + ttlMs });
			return true;
		},
		async smembers(key) {
			const now = Date.now();
			const entry = entries.get(key);
			if (!isLive(entry, now) || entry.kind !== 'set') {
				if (entry && entry.expiresAt <= now) entries.delete(key);
				return [];
			}
			return [...entry.members];
		},
	};
};

export const createUnavailableStringCache = (): StringCache => ({
	async get() {
		return undefined;
	},
	async mget() {
		return undefined;
	},
	async set() {
		return false;
	},
	async setIfAbsent() {
		return undefined;
	},
	async setIfMatch() {
		return undefined;
	},
	async setMany() {
		return false;
	},
	async del() {
		return false;
	},
	async sadd() {
		return false;
	},
	async smembers() {
		return undefined;
	},
});
