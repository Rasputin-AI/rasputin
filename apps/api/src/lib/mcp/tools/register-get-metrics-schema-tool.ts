import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { mcpMetricsSchemaGuide } from '~core/lib/mcp-metrics-schema-guide';
import type { McpContext } from '../mcp-auth';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({});

const outputSchema = z.object({
	schema: z.string(),
});

export const registerGetMetricsSchemaTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_metrics_schema',
		{
			description:
				'How to query Rasputin execution and function metrics with query_metrics. Call this before writing SQL. Covers relations, minute vs day grain, and percentile_ms.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async () =>
			runMcpTool(context, 'get_metrics_schema', async () => ({ schema: mcpMetricsSchemaGuide })),
	);
};
