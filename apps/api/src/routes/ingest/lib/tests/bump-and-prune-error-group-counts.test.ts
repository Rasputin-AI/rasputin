import { describe, expect, test } from 'bun:test';
import { DAILY_COUNTS_RETENTION_DAYS } from '../error-grouping/bump-counts/bump-and-prune-error-group-counts';

/** Mirrors the SQL daily prune predicate (UTC YYYY-MM-DD keys vs now − retention). */
const pruneDailyCounts = (map: Record<string, number>, now: Date) => {
	const floor = new Date(now);
	floor.setUTCDate(floor.getUTCDate() - DAILY_COUNTS_RETENTION_DAYS);
	const floorKey = floor.toISOString().slice(0, 10);
	return Object.fromEntries(Object.entries(map).filter(([day]) => day >= floorKey));
};

describe('error group count map bounds', () => {
	test('daily_counts drops keys older than the retention window', () => {
		const now = new Date('2026-07-28T12:00:00.000Z');
		const pruned = pruneDailyCounts(
			{
				'2026-06-01': 9,
				'2026-06-28': 3,
				'2026-07-28': 5,
			},
			now,
		);

		expect(pruned).toEqual({
			'2026-06-28': 3,
			'2026-07-28': 5,
		});
	});
});
