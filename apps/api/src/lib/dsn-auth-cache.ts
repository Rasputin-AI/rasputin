import { randomUUID } from 'node:crypto';
import {
	DSN_AUTH_CACHE_TTL_MS,
	dsnAuthProjectionCacheKey,
	dsnAuthProjectionRevisionKey,
	EXECUTION_RECORDING_CACHE_INVALIDATE_ATTEMPTS,
} from '~core/constants';
import { logger } from '~core/logger';
import { hashValue } from '~utils/crypto';
import { isRecord } from '~utils/is-record';
import type { StringCache } from './string-cache';

export type DsnAuthProjection = {
	dsnId: string;
	projectId: string;
	organizationId: string;
	allowedOrigins: string[];
};

type DsnAuthCacheSource = 'hit' | 'miss' | 'unavailable';

const tokenDigest = (token: string) => hashValue(token, 'sha256');

const projectionKey = (token: string) => dsnAuthProjectionCacheKey(tokenDigest(token));

const revisionKey = (token: string) => dsnAuthProjectionRevisionKey(tokenDigest(token));

const parseProjection = (raw: string): DsnAuthProjection | null => {
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return null;
	}

	if (!isRecord(value)) return null;
	if (typeof value.dsnId !== 'string' || value.dsnId.length === 0) return null;
	if (typeof value.projectId !== 'string' || value.projectId.length === 0) return null;
	if (typeof value.organizationId !== 'string' || value.organizationId.length === 0) return null;
	if (!Array.isArray(value.allowedOrigins)) return null;
	if (value.allowedOrigins.some((origin) => typeof origin !== 'string')) return null;

	return {
		dsnId: value.dsnId,
		projectId: value.projectId,
		organizationId: value.organizationId,
		allowedOrigins: value.allowedOrigins,
	};
};

const retryCacheWrite = async (work: () => Promise<boolean>, publicKeyCount: number) => {
	for (let attempt = 0; attempt < EXECUTION_RECORDING_CACHE_INVALIDATE_ATTEMPTS; attempt++) {
		if (await work()) return;
	}
	logger.warning('Failed to invalidate DSN auth cache', undefined, { publicKeyCount });
};

const readGeneration = async (cache: StringCache, token: string): Promise<string | undefined> => {
	const key = revisionKey(token);
	const existing = await cache.get(key);
	if (existing !== null) return existing;

	const generated = randomUUID();
	const created = await cache.setIfAbsent(key, generated, DSN_AUTH_CACHE_TTL_MS);
	if (created === undefined) return undefined;

	const current = await cache.get(key);
	if (current === undefined) return undefined;
	return current ?? generated;
};

export const resolveDsnAuthProjection = async (
	token: string,
	load: () => Promise<DsnAuthProjection | null>,
	cache: StringCache,
): Promise<{ projection: DsnAuthProjection | null; source: DsnAuthCacheSource }> => {
	const key = projectionKey(token);
	const cached = await cache.get(key);

	if (cached === undefined) {
		return { projection: await load(), source: 'unavailable' };
	}

	if (cached !== null) {
		const projection = parseProjection(cached);
		if (projection) return { projection, source: 'hit' };
	}

	const generation = await readGeneration(cache, token);
	if (generation === undefined) {
		return { projection: await load(), source: 'unavailable' };
	}

	const projection = await load();
	if (!projection) return { projection: null, source: 'miss' };

	// Compare-and-set so a revoke between the generation read and SET cannot restore the token.
	const written = await cache.setIfMatch(
		revisionKey(token),
		generation,
		key,
		JSON.stringify(projection),
		DSN_AUTH_CACHE_TTL_MS,
	);
	if (written === undefined) return { projection, source: 'unavailable' };

	return { projection, source: 'miss' };
};

export const invalidateDsnAuthProjections = async (publicKeys: string[], cache: StringCache) => {
	if (publicKeys.length === 0) return;
	await retryCacheWrite(async () => {
		const bumped = await cache.setMany(
			publicKeys.map((token) => ({
				key: revisionKey(token),
				value: randomUUID(),
				ttlMs: DSN_AUTH_CACHE_TTL_MS,
			})),
		);
		if (!bumped) return false;
		return cache.del(publicKeys.map(projectionKey));
	}, publicKeys.length);
};
