import { z } from 'zod';
import {
	type InvestigationResult,
	investigationResultSchema,
} from './investigation/investigation-result-schema';
import { dateSchema, textIdSchema } from './schema-primitives';

export const conversationReportContentSchema = z.object({
	version: z.literal(1),
	report: investigationResultSchema.nullable(),
});

export const conversationFixContentSchema = z.object({
	version: z.literal(1),
	patch: z.string(),
	base_sha: z.string(),
});

const revisionSchema = z.object({
	id: textIdSchema,
	conversation_id: textIdSchema,
	message_id: textIdSchema,
	position: z.string(),
	created_at: dateSchema,
});

const reportRevisionSchema = revisionSchema.extend({
	kind: z.literal('report'),
	content: conversationReportContentSchema,
});

const fixRevisionSchema = revisionSchema.extend({
	kind: z.literal('fix'),
	content: conversationFixContentSchema,
});

export const conversationRevisionSchema = z.discriminatedUnion('kind', [
	reportRevisionSchema,
	fixRevisionSchema,
]);

export type ConversationRevisionSchema = z.infer<typeof conversationRevisionSchema>;
export type ConversationReportRevision = z.infer<typeof reportRevisionSchema>;
export type ConversationFixRevision = z.infer<typeof fixRevisionSchema>;
export type ConversationFixContent = z.infer<typeof conversationFixContentSchema>;
export type ConversationArtifacts = {
	report: InvestigationResult | null;
	fix: ConversationFixContent;
};
