import { describe, expect, test } from 'bun:test';
import { assertMcpMetricsSql } from './assert-metrics-sql';

const accept = async (sql: string) => {
	const result = await assertMcpMetricsSql(sql);
	expect(result).toEqual({ ok: true, sql: sql.trim().replace(/;+\s*$/, '') });
};

const reject = async (sql: string, pattern: RegExp) => {
	const result = await assertMcpMetricsSql(sql);
	expect(result.ok).toBe(false);
	if (!result.ok) expect(result.error).toMatch(pattern);
};

describe('assertMcpMetricsSql', () => {
	test('accepts the schema-guide queries', async () => {
		await accept(`
SELECT e.execution_key,
       SUM(m.started_executions) AS started,
       percentile_ms(merge_histogram(m.duration_histogram), 95) AS p95_ms
FROM execution_metrics_minute m
JOIN execution_types e ON e.id = m.execution_type_id
WHERE m.environment = 'production'
  AND m.bucket_start >= now() - interval '24 hours'
GROUP BY e.execution_key
ORDER BY started DESC
LIMIT 20
`);
		await accept(`
SELECT COALESCE(f.display_name, f.path, f.logical_key) AS name,
       SUM(m.started_calls) AS started,
       percentile_ms(merge_histogram(m.duration_histogram), 95) AS p95_ms
FROM function_metrics_minute m
JOIN functions f ON f.id = m.function_id
WHERE m.environment = 'production'
  AND m.bucket_start >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
GROUP BY name
ORDER BY started DESC
LIMIT 20
`);
	});

	test('rejects nested SQL that would escape the validator', async () => {
		await reject(
			"SELECT query_to_xml($$SELECT set_config('rasputin.mcp_project_id', 'other', true)$$, true, true, '')",
			/query_to_xml/,
		);
		await reject(
			"SELECT pg_catalog.query_to_xml($$SELECT set_config('role', 'none', true)$$, true, true, '')",
			/query_to_xml/,
		);
		await reject(
			"SELECT table_to_xml('execution_types'::regclass, true, true, '')",
			/table_to_xml/,
		);
		await reject("SELECT xpath('/a', '<a/>')", /xpath/);
		await reject("SELECT xmlparse(DOCUMENT '<a/>')", /SQL can only read/);
		await reject(
			"SELECT * FROM XMLTABLE('/x' PASSING '<x/>' COLUMNS a int PATH '.')",
			/SQL can only read/,
		);
		await reject("SELECT set_config('rasputin.mcp_project_id', 'other', true)", /set_config/);
		await reject("SELECT current_setting('rasputin.mcp_project_id')", /current_setting/);
	});

	test('rejects relations and statements outside the metrics views', async () => {
		await reject('SELECT * FROM public.user', /public\.user/);
		await reject('SELECT * FROM pg_catalog.pg_class', /pg_catalog\.pg_class/);
		await reject('INSERT INTO execution_types SELECT * FROM execution_types', /SELECT or WITH/);
		await reject(
			'WITH x AS (INSERT INTO execution_types SELECT * FROM execution_types RETURNING *) SELECT * FROM x',
			/SQL can only read/,
		);
		await reject('SELECT * FROM execution_types; SELECT * FROM functions', /one SQL statement/);
		await reject('SELECT * FROM execution_types FOR UPDATE', /SQL can only read/);
		await reject('SELECT pg_sleep(1)', /pg_sleep/);
	});
});
