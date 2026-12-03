import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { FUNCTION_LIST_RANGES, MCP_READ_SCOPE } from '~core/constants';
import {
	environmentSchema,
	gitShaSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { getFunctionMetrics } from '../queries/get-function-metrics';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const logicalKeySchema = z
	.string()
	.regex(/^[0-9a-f]{64}$/)
	.describe('64-hex logical key from list_functions.');

const identityKindSchema = z.enum(['stable', 'release_scoped']);

const functionMetricSummarySchema = z.object({
	startedCalls: z.string().nullable(),
	completedCalls: z.string().nullable(),
	failedCalls: z.string().nullable(),
	failureRate: z.number().nullable(),
	durationSampleCount: z.string().nullable(),
	averageDurationMs: z.number().nullable(),
	p50DurationMs: z.number().nullable(),
	p95DurationMs: z.number().nullable(),
	p50Overflow: z.boolean(),
	p95Overflow: z.boolean(),
});

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project that owns the function.'),
	logicalKey: logicalKeySchema,
	environment: environmentSchema.describe('Environment whose metrics to load.'),
	range: z
		.enum(FUNCTION_LIST_RANGES)
		.default('24h')
		.describe('Time window. custom requires from and to.'),
	release: gitShaSchema.optional().describe('Only this release for a release-scoped identity.'),
	executionTypeId: textIdSchema
		.optional()
		.describe('Restrict metrics and average calls per execution to this execution type.'),
	from: z.iso.datetime().optional().describe('Window start. Required when range is custom.'),
	to: z.iso.datetime().optional().describe('Window end. Must land on a minute boundary.'),
});

const outputSchema = z.object({
	function: z
		.object({
			logicalKey: z.string(),
			identityKind: identityKindSchema,
			bindingName: z.string().nullable(),
			path: z.string().nullable(),
			sourceRelease: z.string(),
			observedReleases: z.array(z.string()),
			url: z.string(),
			from: z.string(),
			to: z.string(),
			bucketMinutes: z.number().int(),
			executionTypeId: z.string().nullable(),
			averageCallsPerExecution: z.number().nullable(),
			summary: functionMetricSummarySchema,
			executions: z.array(
				z.object({
					id: z.string(),
					executionKey: z.string(),
					environment: environmentSchema,
					kind: runtimeExecutionKindSchema,
					httpMethod: z.string().nullable(),
					route: z.string().nullable(),
					name: z.string().nullable(),
					startedCalls: z.string(),
					failedCalls: z.string(),
					p95DurationMs: z.number().nullable(),
					p95Overflow: z.boolean(),
					averageCallsPerExecution: z.number().nullable(),
				}),
			),
			history: z.array(functionMetricSummarySchema.extend({ from: z.string(), to: z.string() })),
		})
		.nullable(),
});

export const registerGetFunctionMetricsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_function_metrics',
		{
			description:
				'Get one function: summary metrics, per-bucket history, and the execution types that called it. Returns null if it is inaccessible or the window is invalid.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_function_metrics', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { function: null };

				return getFunctionMetrics({
					organizationId: project.organizationId,
					projectId: project.id,
					logicalKey: input.logicalKey,
					environment: input.environment,
					range: input.range,
					release: input.release,
					executionTypeId: input.executionTypeId,
					from: input.from,
					to: input.to,
				});
			}),
	);
};
