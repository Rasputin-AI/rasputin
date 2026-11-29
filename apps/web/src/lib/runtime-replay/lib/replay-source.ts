import { replaySourcePathsEqual } from '~core/lib/runtime-replay';

export type ReplaySourceCacheEntry = {
	lines: string[] | null;
	reason: string | null;
	release: string | null;
	candidates: string[];
};

export type ReplaySourceRequest = {
	path: string;
	packageName?: string;
	cacheKey: string;
};

export type ReplaySourceLoader = (request: ReplaySourceRequest) => Promise<ReplaySourceCacheEntry>;

export const emptyReplaySourceEntry = (): ReplaySourceCacheEntry => ({
	lines: null,
	reason: 'not_found',
	release: null,
	candidates: [],
});

export const replaySourceCacheKey = (packageName: string | undefined, path: string) =>
	`${packageName ?? ''}\0${path}`;

const parseReplaySourceCacheKey = (key: string) => {
	const sep = key.indexOf('\0');
	if (sep < 0) return null;
	return { packageName: key.slice(0, sep), path: key.slice(sep + 1) };
};

const sameReplaySourceFile = (
	request: Pick<ReplaySourceRequest, 'path' | 'packageName'>,
	key: string,
) => {
	const parts = parseReplaySourceCacheKey(key);
	if (!parts || parts.packageName !== (request.packageName ?? '')) return false;
	return replaySourcePathsEqual(parts.path, request.path);
};

const replaySourceCacheNeighbor = (
	cache: Record<string, ReplaySourceCacheEntry>,
	request: ReplaySourceRequest,
) => {
	for (const [key, entry] of Object.entries(cache)) {
		if (key === request.cacheKey) continue;
		if (sameReplaySourceFile(request, key)) return entry;
	}
	return undefined;
};

export const replaySourceCacheLookup = (
	cache: Record<string, ReplaySourceCacheEntry>,
	request: ReplaySourceRequest | null,
): ReplaySourceCacheEntry | undefined => {
	if (!request) return undefined;
	const exact = cache[request.cacheKey];
	if (exact) return exact;
	const neighbor = replaySourceCacheNeighbor(cache, request);
	return neighbor?.lines ? neighbor : undefined;
};

export const shouldFetchReplaySource = (
	request: ReplaySourceRequest,
	cache: Record<string, ReplaySourceCacheEntry>,
	inflight: Iterable<string>,
) => {
	if (cache[request.cacheKey] !== undefined) return false;
	for (const key of inflight) {
		if (key === request.cacheKey || sameReplaySourceFile(request, key)) return false;
	}
	return replaySourceCacheNeighbor(cache, request)?.lines == null;
};
