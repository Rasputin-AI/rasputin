import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { runtimeExecutionKindSchema, textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { listRecordings } from '../queries/list-recordings';
import { requireAccessibleProject } from '../require-accessible-project';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project that owns the execution type.'),
	executionTypeId: textIdSchema.describe('Execution type from list_execution_types.'),
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	cursor: z
		.string()
		.min(1)
		.max(2048)
		.optional()
		.describe('Opaque cursor from nextCursor. Invalid cursors return an empty page.'),
});

const outputSchema = z.object({
	recordings: z.array(
		z.object({
			id: z.string(),
			outcome: z.enum(['success', 'error']),
			kind: runtimeExecutionKindSchema,
			requestMethod: z.string().nullable(),
			requestStatus: z.number().int().nullable(),
			durationMs: z.number().nullable(),
			createdAt: z.string(),
		}),
	),
	nextCursor: z.string().nullable(),
});

export const registerListExecutionRecordingsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_execution_recordings',
		{
			description:
				'List captured execution recordings for one execution type. Does not include runtime state; use get_execution_recording for a capture. Inaccessible types return an empty page.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_execution_recordings', async () => {
				const project = await requireAccessibleProject(context.userId, input.projectId);
				if (!project) return { recordings: [], nextCursor: null };

				return listRecordings({
					organizationId: project.organizationId,
					projectId: project.id,
					executionTypeId: input.executionTypeId,
					limit: input.limit,
					cursor: input.cursor,
				});
			}),
	);
};
