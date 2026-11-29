import {
	MCP_METRICS_QUERY_MAX_BYTES,
	MCP_METRICS_QUERY_MAX_ROWS,
	MCP_METRICS_QUERY_TIMEOUT_MS,
} from '../constants';

export const mcpMetricsSchemaGuide = `Read-only SQL catalog for Rasputin execution and function metrics.

The query_metrics tool already scopes every view to the projectId you pass. Do not query public tables. Always filter environment and bucket_start. Use SUM/AVG, never COUNT(*) for call volume — each row is already an aggregation.

Relations (schema mcp; search_path is set for you):

execution_types
  id, project_id, environment, execution_key, kind, http_method, route, name, first_seen_at, last_seen_at
  HTTP routes, jobs, and similar. Join metrics.execution_type_id = execution_types.id.

functions
  id, project_id, logical_key, identity_kind, release, display_name, display_path, path, binding_name, declaration_kind, is_static, created_at
  Join function_metrics.function_id = functions.id. logical_key is the 64-hex identity from list_functions.

execution_metrics_minute / function_metrics_minute
  One row per UTC minute. Use for windows of a few hours (1h, 24h).
  Shared metric columns: measurement_format, bucket_start, duration_sample_count, duration_sample_sum_us, duration_sample_min_us, duration_sample_max_us, duration_histogram, invalid_timing_count.
  Execution also has: release, execution_type_id, started_executions, completed_executions, failed_executions.
  Function also has: function_id, execution_type_id, started_calls, completed_calls, failed_calls.

execution_metrics_day / function_metrics_day
  One row per completed UTC day that has been rolled up. Use for 7d and longer.
  Same columns as minute, plus first_observed_at, last_observed_at.
  Today is not in *_day until the day is rolled up — use *_minute for the current UTC day.
  Do not UNION minute and day over the same timestamps; rolled-up days would double-count.

Percentiles
  duration_histogram is a 295-cell array. Do not SELECT it (the tool omits that column). Merge then extract:
    percentile_ms(merge_histogram(duration_histogram), 95)
  Percentile is 1–99. Average duration ms is SUM(duration_sample_sum_us) / NULLIF(SUM(duration_sample_count), 0) / 1000.

Limits: one SELECT or WITH … SELECT, ${MCP_METRICS_QUERY_MAX_ROWS} rows, ${MCP_METRICS_QUERY_MAX_BYTES} bytes, ${MCP_METRICS_QUERY_TIMEOUT_MS / 1000}s timeout. Ordinary aggregates, date_trunc, coalesce, and percentile_ms are allowed; nested SQL (query_to_xml, set_config, XMLTABLE) is not. Postgres errors are returned so you can rewrite. Do not use $1 placeholders; inline literals. The query is already scoped to projectId.

Examples

P95 latency by route, last 24 hours:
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

Hottest functions today:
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
`;
