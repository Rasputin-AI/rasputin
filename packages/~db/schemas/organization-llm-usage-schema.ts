import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationLlmUsageKindSchema = z.enum([
	'triage',
	'investigation',
	'conversation',
	'ingest_redaction',
	'ingest_embedding',
	'ingest_grouping',
]);

const organizationLlmUsageSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema.nullable(),
	investigation_id: textIdSchema.nullable(),
	conversation_message_id: textIdSchema.nullable(),
	usage_kind: organizationLlmUsageKindSchema,
	gateway: z.string().min(1),
	provider: z.string().min(1),
	region: z.string().min(1),
	canonical_model: z.string().min(1),
	provider_model_id: z.string().min(1),
	agent_version: z.string().nullable(),
	input_tokens: z.coerce.number().int().nonnegative(),
	output_tokens: z.coerce.number().int().nonnegative(),
	cache_read_tokens: z.coerce.number().int().nonnegative(),
	cache_write_tokens: z.coerce.number().int().nonnegative(),
	request_count: z.coerce.number().int().positive(),
	created_at: dateSchema,
});

export type OrganizationLlmUsageKind = z.infer<typeof organizationLlmUsageKindSchema>;
export type OrganizationLlmUsageSchema = z.infer<typeof organizationLlmUsageSchema>;
