import { z } from 'zod';
import { CONVERSATION_CONTENT_VERSION } from '~core/constants';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const sourceSchema = z.object({ message_id: z.string(), part_id: z.string() });
const partSchema = z.object({ id: z.string().min(1), source: sourceSchema.optional() });
const detailsSchema = z.object({
	input: z.record(z.string(), z.unknown()),
	output: z.string(),
	error: z.string().nullable(),
	metadata: z.record(z.string(), z.unknown()),
});

const conversationToolStatusSchema = z.enum([
	'pending',
	'running',
	'succeeded',
	'failed',
	'unknown',
]);

export const conversationTodoSchema = z.object({
	content: z.string().min(1),
	status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']),
});

const changedFileSchema = z.object({
	path: z.string(),
	patch: z.string(),
	additions: z.number().int().nonnegative().nullable(),
	deletions: z.number().int().nonnegative().nullable(),
});

const conversationToolPartSchema = partSchema.extend({
	type: z.literal('tool'),
	name: z.string(),
	kind: z.enum(['file', 'search', 'command', 'patch', 'other']),
	status: conversationToolStatusSchema,
	title: z.string(),
	path: z.string().nullable(),
	command: z.string().nullable(),
	pattern: z.string().nullable(),
	exit_code: z.number().int().nullable(),
	files: z.array(changedFileSchema),
	details: detailsSchema,
});

const conversationPartSchema = z.discriminatedUnion('type', [
	partSchema.extend({ type: z.literal('text'), text: z.string() }),
	partSchema.extend({ type: z.literal('reasoning'), text: z.string() }),
	conversationToolPartSchema,
	partSchema.extend({
		type: z.literal('todos'),
		name: z.string(),
		status: conversationToolStatusSchema,
		items: z.array(conversationTodoSchema),
		details: detailsSchema,
	}),
	partSchema.extend({ type: z.literal('diff'), files: z.array(changedFileSchema) }),
	partSchema.extend({
		type: z.literal('report'),
		revision_id: z.string().min(1),
		fix_revision_id: z.string().nullable(),
	}),
	partSchema.extend({ type: z.literal('fix'), revision_id: z.string().min(1) }),
	partSchema.extend({
		type: z.literal('unknown'),
		kind: z.string(),
		payload: z.record(z.string(), z.unknown()),
	}),
]);

export const conversationContentSchema = z.object({
	version: z.literal(CONVERSATION_CONTENT_VERSION),
	parts: z.array(conversationPartSchema),
});

const conversationMessageRoleSchema = z.enum(['user', 'assistant', 'system']);
const conversationSenderTypeSchema = z.enum(['user', 'agent', 'system']);
const conversationMessageStatusSchema = z.enum([
	'pending',
	'running',
	'completed',
	'failed',
	'cancelled',
]);

export const conversationMessageSchema = z.object({
	id: textIdSchema,
	conversation_id: textIdSchema,
	position: z.string().regex(/^\d+$/),
	reply_to_message_id: textIdSchema.nullable(),
	role: conversationMessageRoleSchema,
	sender_type: conversationSenderTypeSchema,
	sender_user_id: textIdSchema.nullable(),
	sender_agent_key: z.string().nullable(),
	status: conversationMessageStatusSchema,
	content: conversationContentSchema,
	source_message_ids: z.array(z.string()),
	model_id: z.string().nullable(),
	error: z.object({ name: z.string(), message: z.string().nullable() }).nullable(),
	created_at: dateSchema,
	updated_at: dateSchema,
	started_at: nullableDateSchema,
	completed_at: nullableDateSchema,
});

export type ConversationMessageSchema = z.infer<typeof conversationMessageSchema>;
export type ConversationMessageRole = z.infer<typeof conversationMessageRoleSchema>;
export type ConversationSenderType = z.infer<typeof conversationSenderTypeSchema>;
export type ConversationMessageStatus = z.infer<typeof conversationMessageStatusSchema>;
export type ConversationContent = z.infer<typeof conversationContentSchema>;
export type ConversationPart = z.infer<typeof conversationPartSchema>;
export type ConversationTodo = z.infer<typeof conversationTodoSchema>;
export type ConversationToolPart = z.infer<typeof conversationToolPartSchema>;
export type ConversationToolStatus = z.infer<typeof conversationToolStatusSchema>;
