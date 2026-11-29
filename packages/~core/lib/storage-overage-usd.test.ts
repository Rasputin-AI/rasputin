import { describe, expect, test } from 'bun:test';
import { GIB_BYTES, HOUR_MS, STORAGE_OVERAGE_USD_PER_GB_MONTH } from '../constants';
import {
	capStorageOverageUsd,
	storageOverageUsd,
	storageOverageUsdForPeriod,
} from './storage-overage-usd';

const gibOver = (gib: number) => ({
	usedBytes: gib * GIB_BYTES,
	includedBytes: 0,
});

describe('storageOverageUsd', () => {
	test('charges the monthly rate for a constant snapshot', () => {
		expect(storageOverageUsd([gibOver(1)])).toBe(STORAGE_OVERAGE_USD_PER_GB_MONTH);
	});
});

describe('storageOverageUsdForPeriod', () => {
	const from = new Date('2026-03-01T00:00:00.000Z');
	const to = new Date('2026-04-01T00:00:00.000Z');
	const periodHours = (to.getTime() - from.getTime()) / HOUR_MS;

	test('treats missing hours as zero instead of scaling the average', () => {
		expect(storageOverageUsdForPeriod([gibOver(1)], from, to)).toBe(
			Math.round((STORAGE_OVERAGE_USD_PER_GB_MONTH / periodHours) * 10_000) / 10_000,
		);
	});

	test('charges the monthly rate when every hour is sampled', () => {
		const samples = Array.from({ length: periodHours }, () => gibOver(1));
		expect(storageOverageUsdForPeriod(samples, from, to)).toBe(STORAGE_OVERAGE_USD_PER_GB_MONTH);
	});

	test('returns 0 for an empty window', () => {
		expect(storageOverageUsdForPeriod([gibOver(1)], from, from)).toBe(0);
		expect(storageOverageUsdForPeriod([], from, to)).toBe(0);
	});
});

describe('capStorageOverageUsd', () => {
	test('leaves uncapped overage unchanged', () => {
		expect(capStorageOverageUsd(1.02, null)).toBe(1.02);
	});

	test('clips ingest overshoot to the spend limit', () => {
		expect(capStorageOverageUsd(1.02, 1)).toBe(1);
		expect(capStorageOverageUsd(0.4, 1)).toBe(0.4);
		expect(capStorageOverageUsd(0.4, 0)).toBe(0);
	});
});
