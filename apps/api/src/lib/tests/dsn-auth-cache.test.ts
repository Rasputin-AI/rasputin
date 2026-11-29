import { describe, expect, test } from 'bun:test';
import { dsnAuthProjectionRevisionKey } from '~core/constants';
import { hashValue } from '~utils/crypto';
import {
	type DsnAuthProjection,
	invalidateDsnAuthProjections,
	resolveDsnAuthProjection,
} from '../dsn-auth-cache';
import { createMemoryStringCache, createUnavailableStringCache } from './string-cache-test-helpers';

const projection: DsnAuthProjection = {
	dsnId: 'dsn_1',
	projectId: 'p1',
	organizationId: 'o1',
	allowedOrigins: ['https://app.example'],
};

describe('resolveDsnAuthProjection', () => {
	test('caches a valid lookup and skips SQL on the next request', async () => {
		const cache = createMemoryStringCache();
		let loads = 0;
		const load = async () => {
			loads += 1;
			return projection;
		};

		const first = await resolveDsnAuthProjection('token-a', load, cache);
		const second = await resolveDsnAuthProjection('token-a', load, cache);

		expect(first).toEqual({ projection, source: 'miss' });
		expect(second).toEqual({ projection, source: 'hit' });
		expect(loads).toBe(1);
	});

	test('does not cache invalid tokens', async () => {
		const cache = createMemoryStringCache();
		let loads = 0;
		const load = async () => {
			loads += 1;
			return null;
		};

		expect(await resolveDsnAuthProjection('random', load, cache)).toEqual({
			projection: null,
			source: 'miss',
		});
		expect(await resolveDsnAuthProjection('random', load, cache)).toEqual({
			projection: null,
			source: 'miss',
		});
		expect(loads).toBe(2);
	});

	test('falls back to SQL when Redis is unavailable', async () => {
		let loads = 0;
		const loaded = await resolveDsnAuthProjection(
			'token-a',
			async () => {
				loads += 1;
				return projection;
			},
			createUnavailableStringCache(),
		);

		expect(loaded).toEqual({ projection, source: 'unavailable' });
		expect(loads).toBe(1);
	});

	test('revocation deletes the cached projection instead of waiting for TTL', async () => {
		const cache = createMemoryStringCache();
		await resolveDsnAuthProjection('token-a', async () => projection, cache);
		await invalidateDsnAuthProjections(['token-a'], cache);

		let loads = 0;
		const loaded = await resolveDsnAuthProjection(
			'token-a',
			async () => {
				loads += 1;
				return null;
			},
			cache,
		);

		expect(loaded).toEqual({ projection: null, source: 'miss' });
		expect(loads).toBe(1);
	});

	test('a load started before revoke does not restore the cached projection', async () => {
		const cache = createMemoryStringCache();
		let releaseLoad = () => {};
		let started = () => {};
		const loadStarted = new Promise<void>((resolve) => {
			started = resolve;
		});
		const blocked = new Promise<void>((resolve) => {
			releaseLoad = resolve;
		});

		const inFlight = resolveDsnAuthProjection(
			'token-a',
			async () => {
				started();
				await blocked;
				return projection;
			},
			cache,
		);

		await loadStarted;
		await invalidateDsnAuthProjections(['token-a'], cache);
		releaseLoad();
		await inFlight;

		let loads = 0;
		const loaded = await resolveDsnAuthProjection(
			'token-a',
			async () => {
				loads += 1;
				return null;
			},
			cache,
		);

		expect(loaded).toEqual({ projection: null, source: 'miss' });
		expect(loads).toBe(1);
	});

	test('a write delayed until after revoke does not restore the cached projection', async () => {
		const inner = createMemoryStringCache();
		let releaseWrite = () => {};
		let started = () => {};
		const writeStarted = new Promise<void>((resolve) => {
			started = resolve;
		});
		const blocked = new Promise<void>((resolve) => {
			releaseWrite = resolve;
		});
		const cache = {
			...inner,
			async setIfMatch(
				watchKey: string,
				expected: string | null,
				key: string,
				value: string,
				ttlMs: number,
			) {
				started();
				await blocked;
				return inner.setIfMatch(watchKey, expected, key, value, ttlMs);
			},
		};

		const inFlight = resolveDsnAuthProjection('token-a', async () => projection, cache);
		await writeStarted;
		await invalidateDsnAuthProjections(['token-a'], cache);
		releaseWrite();
		await inFlight;

		let loads = 0;
		const loaded = await resolveDsnAuthProjection(
			'token-a',
			async () => {
				loads += 1;
				return null;
			},
			cache,
		);

		expect(loaded).toEqual({ projection: null, source: 'miss' });
		expect(loads).toBe(1);
	});

	test('a load that outlives the revoke generation TTL does not restore the cached projection', async () => {
		const cache = createMemoryStringCache();
		let releaseLoad = () => {};
		let started = () => {};
		const loadStarted = new Promise<void>((resolve) => {
			started = resolve;
		});
		const blocked = new Promise<void>((resolve) => {
			releaseLoad = resolve;
		});

		const inFlight = resolveDsnAuthProjection(
			'token-a',
			async () => {
				started();
				await blocked;
				return projection;
			},
			cache,
		);

		await loadStarted;
		await invalidateDsnAuthProjections(['token-a'], cache);
		await cache.del([dsnAuthProjectionRevisionKey(hashValue('token-a', 'sha256'))]);
		releaseLoad();
		await inFlight;

		let loads = 0;
		const loaded = await resolveDsnAuthProjection(
			'token-a',
			async () => {
				loads += 1;
				return null;
			},
			cache,
		);

		expect(loaded).toEqual({ projection: null, source: 'miss' });
		expect(loads).toBe(1);
	});
});
