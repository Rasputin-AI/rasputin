import { MCP_METRICS_QUERY_TIMEOUT_MS } from '~core/constants';
import { pool } from '~db';
import { Projects } from '~db/services';
import { assertMcpMetricsSql } from './assert-metrics-sql';
import { createMetricsQueryDeadline } from './metrics-query-deadline';
import { collectSizedMetricsQueryRows } from './serialize-metrics-query-rows';
import { sizedMetricsQuerySql } from './sized-metrics-query-sql';

type QueryMetricsResult = {
	rows: Record<string, unknown>[];
	truncated: boolean;
	reason: 'inaccessible' | 'invalid_sql' | 'query_failed' | 'too_large' | null;
	error: string | null;
};

const failed = (reason: 'invalid_sql' | 'query_failed', error: string): QueryMetricsResult => ({
	rows: [],
	truncated: false,
	reason,
	error,
});

export const queryMetricsForUser = async (input: {
	userId: string;
	projectId: string;
	sql: string;
}): Promise<QueryMetricsResult> => {
	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});

	if (!project) {
		return { rows: [], truncated: false, reason: 'inaccessible', error: null };
	}

	const parsed = await assertMcpMetricsSql(input.sql);
	if (!parsed.ok) return failed('invalid_sql', parsed.error);

	const client = await pool.connect();
	const deadline = createMetricsQueryDeadline(MCP_METRICS_QUERY_TIMEOUT_MS);

	try {
		await client.query('BEGIN');
		await client.query('SELECT set_config($1, $2, true)', [
			'rasputin.mcp_project_id',
			input.projectId,
		]);
		// statement_timeout resets per FETCH; this caps the whole cursor transaction.
		await client.query(`SET LOCAL transaction_timeout = ${MCP_METRICS_QUERY_TIMEOUT_MS}`);
		await client.query(`SET LOCAL statement_timeout = ${MCP_METRICS_QUERY_TIMEOUT_MS}`);
		await client.query(`SET LOCAL lock_timeout = ${MCP_METRICS_QUERY_TIMEOUT_MS}`);
		await client.query('SET LOCAL transaction_read_only = on');
		await client.query('SET LOCAL ROLE rasputin_mcp_reader');
		await client.query('SET LOCAL search_path = mcp, pg_catalog');
		// Postgres builds a json_agg cell fully; CASE NULL keeps that payload off the wire.
		await client.query(
			`DECLARE mcp_metrics_cur NO SCROLL CURSOR FOR ${sizedMetricsQuerySql(parsed.sql)}`,
		);

		const serialized = await collectSizedMetricsQueryRows(async () => {
			const remainingMs = deadline.remainingMs();
			await client.query(`SET LOCAL statement_timeout = ${remainingMs}`);
			const fetched = await client.query<{ payload: unknown }>('FETCH 1 FROM mcp_metrics_cur');
			const row = fetched.rows[0];
			if (!row) return undefined;
			return { payload: row.payload };
		});

		await client.query('COMMIT');
		return serialized;
	} catch (error) {
		try {
			await client.query('ROLLBACK');
		} catch {
			// The server may already have aborted the transaction after a timeout.
		}

		const message = error instanceof Error ? error.message : 'Query failed.';
		return failed('query_failed', message);
	} finally {
		client.release();
	}
};
