import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import {
	environmentSchema,
	runtimeExecutionKindSchema,
	textIdSchema,
} from '~db/schemas/schema-primitives';
import { ExecutionTypes } from '~db/services';
import type { McpContext } from '../mcp-auth';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project whose execution types to list.'),
	environment: environmentSchema.describe('Only execution types seen in this environment.'),
	q: z
		.string()
		.max(200)
		.optional()
		.describe('Case-insensitive match on execution key. Example: http:POST:/checkout'),
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	offset: z.number().int().min(0).optional().describe('Number of types to skip. Defaults to 0.'),
});

const outputSchema = z.object({
	executionTypes: z.array(
		z.object({
			id: z.string(),
			executionKey: z.string(),
			environment: environmentSchema,
			kind: runtimeExecutionKindSchema,
			httpMethod: z.string().nullable(),
			route: z.string().nullable(),
			name: z.string().nullable(),
			lastSeenAt: z.string().nullable(),
			url: z.string(),
		}),
	),
	nextOffset: z.number().int().nullable(),
});

export const registerListExecutionTypesTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_execution_types',
		{
			description:
				'List execution types for a project in one environment (HTTP routes, jobs, and similar). Use the id with get_execution_metrics and list_execution_recordings, and executionKey with create_recording_session. Inaccessible projects return an empty page.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_execution_types', () =>
				ExecutionTypes.listForUser({
					userId: context.userId,
					projectId: input.projectId,
					environment: input.environment,
					q: input.q,
					limit: input.limit,
					offset: input.offset,
				}),
			),
	);
};
