import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import { resolutionStateSchema } from '~db/schemas/error-group-schema';
import {
	investigationConfidenceSchema,
	investigationStatusSchema,
	remediationTypeSchema,
} from '~db/schemas/investigation/investigation-enums';
import { investigationResultSchema } from '~db/schemas/investigation/investigation-result-schema';
import { textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { getInvestigation } from '../queries/get-investigation';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	investigationId: textIdSchema.describe('Investigation to load.'),
});

const outputSchema = z.object({
	investigation: z
		.object({
			id: z.string(),
			projectId: z.string(),
			errorGroupId: z.string(),
			errorGroupHeadline: z.string().nullable(),
			errorGroupResolutionState: resolutionStateSchema,
			status: investigationStatusSchema,
			confidence: investigationConfidenceSchema.nullable(),
			summary: z.string().nullable(),
			remediationType: remediationTypeSchema.nullable(),
			hasConversation: z.boolean(),
			result: investigationResultSchema.nullable(),
			fixPrUrl: z.string().nullable(),
			errorGroupUrl: z.string(),
			url: z.string(),
		})
		.nullable(),
});

export const registerGetInvestigationTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'get_investigation',
		{
			description:
				'Get an investigation report: status, diagnosis, remediation, and whether a conversation exists. Returns null if it is inaccessible. Use get_investigation_conversation for the transcript.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_investigation', () =>
				getInvestigation({
					userId: context.userId,
					investigationId: input.investigationId,
					contextId: context.contextId,
				}),
			),
	);
};
