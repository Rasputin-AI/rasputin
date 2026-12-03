import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import type { McpContext } from '../mcp-auth';
import { listOrganizations } from '../queries/list-organizations';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	offset: z
		.number()
		.int()
		.min(0)
		.optional()
		.describe('Number of organizations to skip. Defaults to 0.'),
});

const outputSchema = z.object({
	organizations: z.array(
		z.object({
			id: z.string(),
			name: z.string(),
			url: z.string(),
		}),
	),
	nextOffset: z.number().int().nullable(),
});

export const registerListOrganizationsTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_organizations',
		{
			description:
				'List organizations the user belongs to, including those with no projects. Use organization id with list_projects.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_organizations', () =>
				listOrganizations({
					userId: context.userId,
					limit: input.limit,
					offset: input.offset,
				}),
			),
	);
};
