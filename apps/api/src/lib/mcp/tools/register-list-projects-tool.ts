import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { listProjects } from '../queries/list-projects';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	organizationId: textIdSchema
		.optional()
		.describe(
			'Only list projects in this organization. Inaccessible organizations return an empty page.',
		),
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	offset: z.number().int().min(0).optional().describe('Number of projects to skip. Defaults to 0.'),
});

const outputSchema = z.object({
	projects: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			organizationId: z.string(),
			organizationName: z.string(),
			url: z.string(),
		}),
	),
	nextOffset: z.number().int().nullable(),
});

export const registerListProjectsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_projects',
		{
			description:
				'List accessible Rasputin projects and their organizations. Use list_organizations to see orgs with no projects.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_projects', () =>
				listProjects({
					userId: context.userId,
					organizationId: input.organizationId,
					limit: input.limit,
					offset: input.offset,
				}),
			),
	);
};
