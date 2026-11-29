import { describe, expect, test } from 'bun:test';
import {
	groupingRefExpiry,
	shouldRewriteGroupingRefExpiry,
} from '../error-grouping/grouping-refs/grouping-ref-ttl';

describe('grouping ref TTL', () => {
	test('rewrites only when less than a day remains', () => {
		const now = new Date('2026-09-26T12:00:00.000Z');
		const fresh = groupingRefExpiry(now);
		expect(shouldRewriteGroupingRefExpiry(fresh, now)).toBe(false);

		const almostExpired = new Date(now.getTime() + 12 * 60 * 60 * 1000);
		expect(shouldRewriteGroupingRefExpiry(almostExpired, now)).toBe(true);
	});
});
