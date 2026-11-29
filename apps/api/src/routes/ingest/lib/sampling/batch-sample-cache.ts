import type { SampleSnapshot } from './read-sample-state';

type BatchFingerprintState = {
	liveExemplars: number;
	releases: Set<string>;
	environments: Set<string>;
};

type SampleState = {
	liveExemplars: number;
	releaseSeen: boolean;
	environmentSeen: boolean;
};

/**
 * Avoids re-querying sample state for the same group within one batch txn.
 * Seeded from DB on first sight; updated in memory after each keep.
 */
export const createBatchSampleCache = () => {
	const byGroup = new Map<string, BatchFingerprintState>();

	const get = async (
		errorGroupId: string,
		release: string,
		environment: string,
		load: () => Promise<SampleSnapshot>,
	): Promise<SampleState> => {
		let cached = byGroup.get(errorGroupId);
		if (!cached) {
			const loaded = await load();
			cached = {
				liveExemplars: loaded.liveExemplars,
				releases: new Set(loaded.liveReleases),
				environments: new Set(loaded.liveEnvironments),
			};
			byGroup.set(errorGroupId, cached);
		}

		return {
			liveExemplars: cached.liveExemplars,
			releaseSeen: cached.releases.has(release),
			environmentSeen: cached.environments.has(environment),
		};
	};

	const noteStored = (errorGroupId: string, release: string, environment: string) => {
		const cached = byGroup.get(errorGroupId);
		if (!cached) return;

		cached.liveExemplars += 1;
		cached.releases.add(release);
		cached.environments.add(environment);
	};

	return { get, noteStored };
};
