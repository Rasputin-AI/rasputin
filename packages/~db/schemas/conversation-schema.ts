import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const conversationStatusSchema = z.enum(['open', 'closed']);

const conversationSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema.nullable(),
	created_by_user_id: textIdSchema.nullable(),
	agent_key: z.string().min(1),
	title: z.string().nullable(),
	status: conversationStatusSchema,
	boxd_machine_id: z.string().nullable(),
	opencode_server_url: z.url().nullable(),
	opencode_session_id: z.string().nullable(),
	opencode_version: z.string().nullable(),
	composio_session_id: z.string().nullable(),
	composio_mcp_url: z.url().nullable(),
	created_at: dateSchema,
	updated_at: dateSchema,
	closed_at: nullableDateSchema,
});

export type ConversationSchema = z.infer<typeof conversationSchema>;
export type ConversationStatus = z.infer<typeof conversationStatusSchema>;
