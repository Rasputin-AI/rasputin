import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { FUNCTION_LIST_RANGES, FUNCTION_LIST_SORTS, MCP_READ_SCOPE } from '~core/constants';
import { FUNCTION_LIST_ACTIVITIES } from '~core/constants/function-explorer';
import { environmentSchema, textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { listFunctions } from '../queries/list-functions';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const identityKindSchema = z.enum(['stable', 'release_scoped']);

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project whose functions to list.'),
	environment: environmentSchema.describe('Only metrics from this environment.'),
	range: z
		.enum(FUNCTION_LIST_RANGES)
		.default('24h')
		.describe('Time window used for call counts and duration. custom requires from and to.'),
	sort: z
		.enum(FUNCTION_LIST_SORTS)
		.default('calls')
		.describe('Order by started calls, average duration, or failure rate, highest first.'),
	activity: z
		.enum(FUNCTION_LIST_ACTIVITIES)
		.default('all')
		.describe('all lists every function. observed only those with calls in the window.'),
	q: z.string().max(200).optional().describe('Case-insensitive match on function name or path.'),
	named: z.boolean().optional().describe('When true, omit functions that have no binding name.'),
	executionTypeId: textIdSchema
		.optional()
		.describe('Only count metrics attributed to this execution type.'),
	from: z.iso.datetime().optional().describe('Window start. Required when range is custom.'),
	to: z.iso.datetime().optional().describe('Window end. Must land on a minute boundary.'),
	cursor: z
		.string()
		.min(1)
		.max(2048)
		.optional()
		.describe('Opaque cursor from nextCursor. Do not construct this yourself.'),
});

const outputSchema = z.object({
	functions: z.array(
		z.object({
			logicalKey: z.string(),
			identityKind: identityKindSchema,
			release: z.string().nullable(),
			bindingName: z.string().nullable(),
			path: z.string().nullable(),
			startedCalls: z.string().nullable(),
			completedCalls: z.string().nullable(),
			failedCalls: z.string().nullable(),
			failureRate: z.number().nullable(),
			averageDurationMs: z.number().nullable(),
			p95DurationMs: z.number().nullable(),
			p95Overflow: z.boolean(),
			averageCallsPerExecution: z.number().nullable(),
			lastObservedAt: z.string().nullable(),
		}),
	),
	nextCursor: z.string().nullable(),
	from: z.string().nullable(),
	to: z.string().nullable(),
});

export const registerListFunctionsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_functions',
		{
			description:
				'List functions for a project in one environment, with call counts and duration for a time range. Use logicalKey with get_function_metrics. Inaccessible projects or an invalid window return an empty page.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_functions', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { functions: [], nextCursor: null, from: null, to: null };

				return listFunctions({
					organizationId: project.organizationId,
					projectId: project.id,
					environment: input.environment,
					range: input.range,
					sort: input.sort,
					activity: input.activity,
					q: input.q,
					named: input.named,
					executionTypeId: input.executionTypeId,
					from: input.from,
					to: input.to,
					cursor: input.cursor,
				});
			}),
	);
};
