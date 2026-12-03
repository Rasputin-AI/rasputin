import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
	MCP_METRICS_QUERY_MAX_BYTES,
	MCP_METRICS_QUERY_MAX_ROWS,
	MCP_METRICS_QUERY_MAX_SQL_CHARS,
	MCP_READ_SCOPE,
} from '~core/constants';
import { textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { queryMetrics } from '../metrics/query-metrics';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe(
		'Project whose metrics to query. Inaccessible projects return reason inaccessible.',
	),
	sql: z
		.string()
		.min(1)
		.max(MCP_METRICS_QUERY_MAX_SQL_CHARS)
		.describe(
			'One SELECT or WITH … SELECT against mcp metrics views. Call get_metrics_schema first. Already scoped to projectId. Read-only.',
		),
});

const outputSchema = z.object({
	rows: z.array(z.record(z.string(), z.json())),
	truncated: z.boolean(),
	reason: z.enum(['inaccessible', 'invalid_sql', 'query_failed', 'too_large']).nullable(),
	error: z.string().nullable(),
});

export const registerQueryMetricsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'query_metrics',
		{
			description: `Run one read-only SQL SELECT against this project's execution and function metrics. Call get_metrics_schema first. Cannot insert, update, or delete. Capped at ${MCP_METRICS_QUERY_MAX_ROWS} rows and ${MCP_METRICS_QUERY_MAX_BYTES} bytes. Inaccessible projects return reason inaccessible. Invalid or failed SQL returns the error so you can rewrite.`,
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true, destructiveHint: false },
		},
		async (input) =>
			runMcpTool(context, 'query_metrics', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) {
					return { rows: [], truncated: false, reason: 'inaccessible' as const, error: null };
				}

				return queryMetrics({
					projectId: project.id,
					sql: input.sql,
				});
			}),
	);
};
