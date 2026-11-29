import type { Environment } from '~db/schemas/schema-primitives';

type TipCacheEntry = { release: string; deployId: string; cachedAt: number };

const CACHE_TTL_MS = 45 * 1000;
/** In-process tip cache — optimization only; never used for correctness. */
const tipCache = new Map<string, TipCacheEntry>();

export const deployTipCacheKey = (projectId: string, environment: Environment) =>
	`${projectId}:${environment}`;

export const getFreshCachedDeployId = (
	projectId: string,
	environment: Environment,
	release: string,
): string | null => {
	const key = deployTipCacheKey(projectId, environment);
	const cached = tipCache.get(key);
	if (!cached) return null;
	if (cached.release !== release) return null;
	if (Date.now() - cached.cachedAt > CACHE_TTL_MS) {
		tipCache.delete(key);
		return null;
	}
	return cached.deployId;
};

/** Call only after commit, and only when resolveDeploy reported isTip. */
export const rememberDeployTip = (
	projectId: string,
	environment: Environment,
	release: string,
	deployId: string,
): void => {
	tipCache.set(deployTipCacheKey(projectId, environment), {
		release,
		deployId,
		cachedAt: Date.now(),
	});
};
