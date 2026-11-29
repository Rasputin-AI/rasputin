import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import {
	errorGroupClassificationSchema,
	resolutionStateSchema,
} from '~db/schemas/error-group-schema';
import { environmentSchema, textIdSchema } from '~db/schemas/schema-primitives';
import { ErrorGroups } from '~db/services';
import type { McpContext } from '../mcp-auth';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	projectId: textIdSchema.describe('Project to list errors for.'),
	environment: environmentSchema.describe('Only groups with occurrences in this environment.'),
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	offset: z.number().int().min(0).optional().describe('Number of groups to skip. Defaults to 0.'),
});

const outputSchema = z.object({
	errorGroups: z.array(
		z.object({
			id: z.string(),
			projectId: z.string(),
			projectName: z.string(),
			organizationId: z.string(),
			headline: z.string().nullable(),
			message: z.string(),
			errorType: z.string(),
			classification: errorGroupClassificationSchema.nullable(),
			resolutionState: resolutionStateSchema,
			createdAt: z.string(),
			url: z.string(),
		}),
	),
	nextOffset: z.number().int().nullable(),
});

export const registerListErrorGroupsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_error_groups',
		{
			description:
				'List open, triaged error groups for a project in one environment. Inaccessible projects return an empty page.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_error_groups', () =>
				ErrorGroups.listForUser({
					userId: context.userId,
					projectId: input.projectId,
					environment: input.environment,
					limit: input.limit,
					offset: input.offset,
				}),
			),
	);
};
