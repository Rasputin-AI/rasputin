import { describe, expect, test } from 'bun:test';
import { MCP_METRICS_QUERY_TIMEOUT_MS } from '~core/constants';
import { createMetricsQueryDeadline, MetricsQueryTimeout } from './metrics-query-deadline';
import { collectSizedMetricsQueryRows } from './serialize-metrics-query-rows';

describe('createMetricsQueryDeadline', () => {
	test('returns remaining time until the deadline', () => {
		let now = 1_000;
		const deadline = createMetricsQueryDeadline(MCP_METRICS_QUERY_TIMEOUT_MS, () => now);
		expect(deadline.remainingMs()).toBe(MCP_METRICS_QUERY_TIMEOUT_MS);
		now = 4_000;
		expect(deadline.remainingMs()).toBe(5_000);
	});

	test('throws once the deadline has passed', () => {
		let now = 0;
		const deadline = createMetricsQueryDeadline(MCP_METRICS_QUERY_TIMEOUT_MS, () => now);
		now = MCP_METRICS_QUERY_TIMEOUT_MS;
		expect(() => deadline.remainingMs()).toThrow(MetricsQueryTimeout);
	});
});

describe('collectSizedMetricsQueryRows', () => {
	test('expires when several fast fetches exceed the total deadline', async () => {
		let now = 0;
		const deadline = createMetricsQueryDeadline(MCP_METRICS_QUERY_TIMEOUT_MS, () => now);
		let fetches = 0;

		await expect(
			collectSizedMetricsQueryRows(async () => {
				deadline.remainingMs();
				fetches += 1;
				now += 3_000;
				return { payload: { n: fetches } };
			}),
		).rejects.toBeInstanceOf(MetricsQueryTimeout);

		expect(fetches).toBe(3);
	});
});
