import { describe, expect, test } from 'bun:test';
import { MCP_METRICS_QUERY_MAX_BYTES, MCP_METRICS_QUERY_MAX_ROWS } from '~core/constants';
import { sizedMetricsQuerySql } from './sized-metrics-query-sql';

describe('sizedMetricsQuerySql', () => {
	test('measures jsonb on the server and omits oversized payloads', () => {
		const sql = sizedMetricsQuerySql('SELECT 1 AS n');
		expect(sql).toContain('to_jsonb(mcp_metrics_query)');
		expect(sql).toContain(`octet_length(payload::text) > ${MCP_METRICS_QUERY_MAX_BYTES}`);
		expect(sql).toContain('THEN NULL');
		expect(sql).toContain(`LIMIT ${MCP_METRICS_QUERY_MAX_ROWS + 1}`);
		expect(sql).toContain('SELECT 1 AS n');
	});
});
