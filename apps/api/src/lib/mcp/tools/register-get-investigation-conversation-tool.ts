import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_READ_SCOPE } from '~core/constants';
import {
	conversationMessageSchema,
	conversationTodoSchema,
} from '~db/schemas/conversation-message-schema';
import { textIdSchema } from '~db/schemas/schema-primitives';
import type { McpContext } from '../mcp-auth';
import { listInvestigationConversation } from '../queries/list-investigation-conversation';
import { runMcpTool } from '../tool-result';

const inputSchema = z.object({
	investigationId: textIdSchema.describe('Investigation whose persisted conversation to read.'),
	before: conversationMessageSchema.shape.position
		.optional()
		.describe('Return messages before this position. Use nextBefore from the previous page.'),
	limit: z
		.number()
		.int()
		.min(1)
		.max(50)
		.optional()
		.describe('Page size. Defaults to 50. Patches and tool payloads are omitted.'),
});

const outputSchema = z.object({
	conversation: z
		.object({
			hasConversation: z.boolean(),
			messages: z.array(
				z.object({
					id: z.string(),
					role: conversationMessageSchema.shape.role,
					senderType: conversationMessageSchema.shape.sender_type,
					status: conversationMessageSchema.shape.status,
					createdAt: z.string(),
					error: conversationMessageSchema.shape.error,
					text: z.string(),
					tools: z.array(
						z.object({
							name: z.string(),
							title: z.string(),
							kind: z.string(),
							status: z.string(),
						}),
					),
					todos: conversationTodoSchema.array(),
					changedFiles: z.array(z.string()),
					hasReport: z.boolean(),
					hasFix: z.boolean(),
				}),
			),
			nextBefore: z.string().nullable(),
		})
		.nullable(),
});

export const registerGetInvestigationConversationTool = (
	server: McpServer,
	context: McpContext,
) => {
	server.registerTool(
		'get_investigation_conversation',
		{
			description:
				'Read the persisted investigation conversation. Omits patches and tool payloads. Returns null if the investigation is inaccessible.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: true },
		},
		async (input) =>
			runMcpTool(context, 'get_investigation_conversation', () =>
				listInvestigationConversation({
					userId: context.userId,
					investigationId: input.investigationId,
					before: input.before,
					limit: input.limit,
				}),
			),
	);
};
