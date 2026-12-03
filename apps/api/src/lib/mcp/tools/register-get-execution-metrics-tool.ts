import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { FUNCTION_LIST_RANGES, MCP_READ_SCOPE } from '~core/constants';
import {
	environmentSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { getExecutionMetrics } from '../queries/get-execution-metrics';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const executionMetricSummarySchema = z.object({
	startedExecutions: z.string().nullable(),
	completedExecutions: z.string().nullable(),
	failedExecutions: z.string().nullable(),
	failureRate: z.number().nullable(),
	durationSampleCount: z.string().nullable(),
	averageDurationMs: z.number().nullable(),
	p50DurationMs: z.number().nullable(),
	p95DurationMs: z.number().nullable(),
	p99DurationMs: z.number().nullable(),
	p50Overflow: z.boolean(),
	p95Overflow: z.boolean(),
	p99Overflow: z.boolean(),
});

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project that owns the execution type.'),
	executionTypeId: textIdSchema.describe('Execution type from list_execution_types.'),
	environment: environmentSchema.describe('Must match the execution type environment.'),
	range: z
		.enum(FUNCTION_LIST_RANGES)
		.default('24h')
		.describe('Time window. custom requires from and to.'),
	from: z.iso.datetime().optional().describe('Window start. Required when range is custom.'),
	to: z.iso.datetime().optional().describe('Window end. Must land on a minute boundary.'),
});

const outputSchema = z.object({
	metrics: z
		.object({
			executionTypeId: z.string(),
			executionKey: z.string(),
			environment: environmentSchema,
			kind: runtimeExecutionKindSchema,
			httpMethod: z.string().nullable(),
			route: z.string().nullable(),
			name: z.string().nullable(),
			url: z.string(),
			from: z.string(),
			to: z.string(),
			bucketMinutes: z.number().int(),
			summary: executionMetricSummarySchema,
			history: z.array(executionMetricSummarySchema.extend({ from: z.string(), to: z.string() })),
		})
		.nullable(),
});

export const registerGetExecutionMetricsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_execution_metrics',
		{
			description:
				'Get duration and failure metrics for one execution type over a time range, including per-bucket history. Returns null if it is inaccessible or the window is invalid.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_execution_metrics', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { metrics: null };

				return getExecutionMetrics({
					organizationId: project.organizationId,
					projectId: project.id,
					executionTypeId: input.executionTypeId,
					environment: input.environment,
					range: input.range,
					from: input.from,
					to: input.to,
				});
			}),
	);
};
