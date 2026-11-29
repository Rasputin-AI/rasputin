import { type McpServer, requireScopes } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { MCP_FEEDBACK_FIELD_LIMITS, MCP_READ_SCOPE } from '~core/constants';
import type { McpContext } from '../mcp-auth';
import { submitMcpFeedback } from '../submit-mcp-feedback';
import { runMcpTool } from '../tool-result';

const tryingToDo = z
	.string()
	.min(1)
	.max(MCP_FEEDBACK_FIELD_LIMITS.tryingToDo)
	.describe('What you were trying to do. Do not include customer stacks or runtime payloads.');

const details = z
	.string()
	.min(1)
	.max(MCP_FEEDBACK_FIELD_LIMITS.details)
	.optional()
	.describe('Short extra notes. Do not include stacks, recordings, or secrets.');

const inputSchema = z.discriminatedUnion('kind', [
	z.object({
		kind: z.literal('wrong_tool'),
		tryingToDo,
		tool: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.tool)
			.describe('Name of the existing tool that was wrong.'),
		suggestedShape: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.suggestedShape)
			.optional()
			.describe('How that tool should work instead. Do not paste captured customer data.'),
		details,
	}),
	z.object({
		kind: z.literal('new_tool'),
		tryingToDo,
		tool: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.tool)
			.describe('Name you want for the new tool.'),
		suggestedShape: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.suggestedShape)
			.describe(
				'Suggested input and output for the new tool. Do not paste captured customer data.',
			),
		details,
	}),
	z.object({
		kind: z.literal('other'),
		tryingToDo,
		tool: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.tool)
			.optional()
			.describe('Related tool name, if any.'),
		suggestedShape: z
			.string()
			.min(1)
			.max(MCP_FEEDBACK_FIELD_LIMITS.suggestedShape)
			.optional()
			.describe('Suggested shape, if any. Do not paste captured customer data.'),
		details,
	}),
]);

const outputSchema = z.object({
	submitted: z.boolean(),
	reason: z.enum(['rate_limited']).nullable(),
});

export const registerSubmitFeedbackTool = (server: McpServer, context: McpContext) => {
	server.registerTool(
		'submit_feedback',
		{
			description:
				'Send product feedback to the Rasputin team. Use kind new_tool to request a tool that does not exist, wrong_tool when an existing tool behaved wrongly, or other for anything else. Do not send customer stacks or recordings. Limited to 5 submissions per 10 minutes.',
			inputSchema,
			outputSchema,
			scopeChallenge: requireScopes(MCP_READ_SCOPE),
			annotations: { readOnlyHint: false, destructiveHint: false },
		},
		async (input) =>
			runMcpTool(context, 'submit_feedback', () =>
				submitMcpFeedback({
					userId: context.userId,
					clientId: context.clientId,
					contextId: context.contextId,
					kind: input.kind,
					tryingToDo: input.tryingToDo,
					tool: input.tool,
					suggestedShape: input.suggestedShape,
					details: input.details,
				}),
			),
	);
};
