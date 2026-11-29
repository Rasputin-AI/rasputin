import { describe, expect, test } from 'bun:test';
import {
	FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT,
	MCP_METRICS_QUERY_MAX_BYTES,
	MCP_METRICS_QUERY_MAX_ROWS,
} from '~core/constants';
import {
	collectSizedMetricsQueryRows,
	serializeMetricsQueryRows,
} from './serialize-metrics-query-rows';

describe('serializeMetricsQueryRows', () => {
	test('omits duration_histogram by column name, including short arrays', () => {
		const result = serializeMetricsQueryRows([{ duration_histogram: [1, 2], n: 1 }]);
		expect(result).toEqual({
			rows: [{ duration_histogram: '[omitted; use percentile_ms]', n: 1 }],
			truncated: false,
			reason: null,
			error: null,
		});
	});

	test('keeps a 295-element array on any other column', () => {
		const executionIds = Array.from(
			{ length: FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT },
			(_, index) => index,
		);
		const result = serializeMetricsQueryRows([{ execution_ids: executionIds }]);
		expect(result.reason).toBeNull();
		expect(result.rows[0]?.execution_ids).toEqual(executionIds);
	});

	test('stringifies bigint values', () => {
		const result = serializeMetricsQueryRows([{ started: 9n }]);
		expect(result.rows).toEqual([{ started: '9' }]);
	});

	test('rejects an oversized field without keeping that row', () => {
		const fat = 'x'.repeat(MCP_METRICS_QUERY_MAX_BYTES + 1);
		const result = serializeMetricsQueryRows([{ a: 'ok' }, { a: fat }]);
		expect(result.rows).toEqual([{ a: 'ok' }]);
		expect(result.truncated).toBe(true);
		expect(result.reason).toBe('too_large');
	});

	test('returns no rows when the first field exceeds the budget', () => {
		const fat = 'x'.repeat(MCP_METRICS_QUERY_MAX_BYTES + 1);
		const result = serializeMetricsQueryRows([{ a: fat }]);
		expect(result.rows).toEqual([]);
		expect(result.reason).toBe('too_large');
	});
});

describe('collectSizedMetricsQueryRows', () => {
	const pull = (rows: { payload: unknown }[]) => {
		let index = 0;
		return async () => rows[index++];
	};

	test('stops before a payload Postgres already refused to send', async () => {
		const result = await collectSizedMetricsQueryRows(
			pull([{ payload: { n: 1 } }, { payload: null }]),
		);
		expect(result.rows).toEqual([{ n: 1 }]);
		expect(result.reason).toBe('too_large');
		expect(result.truncated).toBe(true);
	});

	test('does not keep a later oversized in-memory row', async () => {
		const fat = 'x'.repeat(MCP_METRICS_QUERY_MAX_BYTES + 1);
		const result = await collectSizedMetricsQueryRows(
			pull([{ payload: { n: 1 } }, { payload: { a: fat } }]),
		);
		expect(result.rows).toEqual([{ n: 1 }]);
		expect(result.reason).toBe('too_large');
	});

	test('marks truncation after the row cap without keeping extra rows', async () => {
		const rows = Array.from({ length: MCP_METRICS_QUERY_MAX_ROWS + 3 }, (_, n) => ({
			payload: { n },
		}));
		const result = await collectSizedMetricsQueryRows(pull(rows));
		expect(result.rows).toHaveLength(MCP_METRICS_QUERY_MAX_ROWS);
		expect(result.truncated).toBe(true);
		expect(result.reason).toBeNull();
		expect(result.rows[0]).toEqual({ n: 0 });
		expect(result.rows.at(-1)).toEqual({ n: MCP_METRICS_QUERY_MAX_ROWS - 1 });
	});
});
