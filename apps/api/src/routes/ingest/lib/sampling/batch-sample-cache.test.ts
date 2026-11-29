import { describe, expect, test } from 'bun:test';
import { createBatchSampleCache } from './batch-sample-cache';

describe('createBatchSampleCache', () => {
	test('seeds all live releases so a later event in the batch sees them', async () => {
		const cache = createBatchSampleCache();
		let loads = 0;

		const first = await cache.get('grp', 'bbb', 'production', async () => {
			loads += 1;
			return { liveExemplars: 5, liveReleases: ['aaa'], liveEnvironments: ['production'] };
		});

		expect(first).toEqual({ liveExemplars: 5, releaseSeen: false, environmentSeen: true });
		expect(loads).toBe(1);

		const second = await cache.get('grp', 'aaa', 'production', async () => {
			throw new Error('should not reload');
		});

		expect(second).toEqual({ liveExemplars: 5, releaseSeen: true, environmentSeen: true });
		expect(loads).toBe(1);
	});

	test('noteStored counts the keep and marks the release and environment seen', async () => {
		const cache = createBatchSampleCache();

		await cache.get('grp', 'bbb', 'local', async () => ({
			liveExemplars: 5,
			liveReleases: ['aaa'],
			liveEnvironments: ['production'],
		}));
		cache.noteStored('grp', 'bbb', 'local');

		expect(
			await cache.get('grp', 'bbb', 'local', async () => {
				throw new Error('should not reload');
			}),
		).toEqual({ liveExemplars: 6, releaseSeen: true, environmentSeen: true });
	});
});
