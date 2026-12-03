import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import {
	errorGroupClassificationSchema,
	resolutionStateSchema,
} from '~db/schemas/error-group-schema';
import {
	investigationConfidenceSchema,
	investigationStatusSchema,
} from '~db/schemas/investigation/investigation-enums';
import { frameResolutionSchema, stackFrameSchema } from '~db/schemas/occurrence-schema';
import { environmentSchema, resolvedViaSchema, textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { getErrorGroup } from '../queries/get-error-group';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	errorGroupId: textIdSchema.describe('Error group to load.'),
	environment: environmentSchema.describe('Environment whose occurrence stats and stack to use.'),
});

const outputSchema = z.object({
	errorGroup: z
		.object({
			id: z.string(),
			projectId: z.string(),
			projectName: z.string(),
			organizationId: z.string(),
			environment: environmentSchema,
			headline: z.string().nullable(),
			message: z.string(),
			errorType: z.string(),
			culprit: z.string().nullable(),
			classification: errorGroupClassificationSchema.nullable(),
			resolutionState: resolutionStateSchema,
			resolvedVia: resolvedViaSchema.nullable(),
			occurrenceCount: z.number().int(),
			firstSeenAt: z.string(),
			lastSeenAt: z.string(),
			url: z.string(),
			latestInvestigation: z
				.object({
					id: z.string(),
					status: investigationStatusSchema,
					confidence: investigationConfidenceSchema.nullable(),
					summary: z.string().nullable(),
					url: z.string(),
				})
				.nullable(),
			stack: z
				.object({
					occurrenceId: z.string(),
					release: z.string(),
					occurredAt: z.string(),
					resolution: frameResolutionSchema.nullable(),
					throwFrameIndex: z.number().int(),
					usedFallback: z.boolean(),
					frames: stackFrameSchema.array(),
				})
				.nullable(),
		})
		.nullable(),
});

export const registerGetErrorGroupTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_error_group',
		{
			description:
				'Get one error group: message, best stack, occurrence counts, and latest investigation. Returns null if it is inaccessible or has no environment stats for that environment.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_error_group', () =>
				getErrorGroup({
					userId: context.userId,
					errorGroupId: input.errorGroupId,
					environment: input.environment,
				}),
			),
	);
};
