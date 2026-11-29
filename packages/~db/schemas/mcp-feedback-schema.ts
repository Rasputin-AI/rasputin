import { z } from 'zod';
import { MCP_FEEDBACK_FIELD_LIMITS } from '~core/constants';
import { dateSchema, textIdSchema } from './schema-primitives';

const mcpFeedbackKindSchema = z.enum(['wrong_tool', 'new_tool', 'other']);

const mcpFeedbackSchema = z.object({
	id: textIdSchema,
	user_id: textIdSchema,
	client_id: z.string().min(1),
	kind: mcpFeedbackKindSchema,
	trying_to_do: z.string().min(1).max(MCP_FEEDBACK_FIELD_LIMITS.tryingToDo),
	tool: z.string().min(1).max(MCP_FEEDBACK_FIELD_LIMITS.tool).nullable(),
	suggested_shape: z.string().min(1).max(MCP_FEEDBACK_FIELD_LIMITS.suggestedShape).nullable(),
	details: z.string().min(1).max(MCP_FEEDBACK_FIELD_LIMITS.details).nullable(),
	created_at: dateSchema,
});

export type McpFeedbackKind = z.infer<typeof mcpFeedbackKindSchema>;
export type McpFeedbackSchema = z.infer<typeof mcpFeedbackSchema>;
