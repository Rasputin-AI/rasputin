import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { errorOriginSchema, occurrenceSampleReasonSchema } from '~db/schemas/occurrence-schema';
import { environmentSchema, textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { listOccurrences } from '../queries/list-occurrences';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	errorGroupId: textIdSchema.describe('Error group whose sampled occurrences to list.'),
	environment: environmentSchema.describe('Only occurrences from this environment.'),
	limit: z.number().int().min(1).max(100).optional().describe('Page size. Defaults to 50.'),
	offset: z
		.number()
		.int()
		.min(0)
		.optional()
		.describe('Number of occurrences to skip. Defaults to 0.'),
});

const outputSchema = z.object({
	occurrences: z.array(
		z.object({
			id: z.string(),
			occurredAt: z.string(),
			release: z.string(),
			environment: environmentSchema,
			origin: errorOriginSchema,
			sampleReason: occurrenceSampleReasonSchema,
			requestMethod: z.string().nullable(),
			requestRoute: z.string().nullable(),
			requestStatus: z.number().int().nullable(),
			hasRuntimeState: z.boolean(),
		}),
	),
	nextOffset: z.number().int().nullable(),
});

export const registerListOccurrencesTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'list_occurrences',
		{
			description:
				'List sampled occurrences for an error group. Does not include runtime state; use get_occurrence_runtime_state for a capture. Inaccessible groups return an empty page.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'list_occurrences', () =>
				listOccurrences({
					userId: context.userId,
					errorGroupId: input.errorGroupId,
					environment: input.environment,
					limit: input.limit,
					offset: input.offset,
				}),
			),
	);
};
