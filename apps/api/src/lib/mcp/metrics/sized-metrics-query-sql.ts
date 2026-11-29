import { MCP_METRICS_QUERY_MAX_BYTES, MCP_METRICS_QUERY_MAX_ROWS } from '~core/constants';

export const sizedMetricsQuerySql = (sql: string) =>
	`SELECT CASE
	WHEN octet_length(payload::text) > ${MCP_METRICS_QUERY_MAX_BYTES} THEN NULL
	ELSE payload
END AS payload
FROM (
	SELECT to_jsonb(mcp_metrics_query) AS payload
	FROM (
${sql}
	) AS mcp_metrics_query
	LIMIT ${MCP_METRICS_QUERY_MAX_ROWS + 1}
) AS mcp_metrics_sized`;
