import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const alertMessageProviderSchema = z.enum(['discord', 'slack']);
const alertMessageKindSchema = z.enum(['error_alert', 'investigation_result']);

const alertMessageSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	provider: alertMessageProviderSchema,
	kind: alertMessageKindSchema,
	error_group_id: textIdSchema,
	investigation_id: textIdSchema.nullable(),
	channel_id: textIdSchema,
	message_id: textIdSchema,
	parent_message_id: textIdSchema.nullable(),
	body: z.string(),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type AlertMessageProvider = z.infer<typeof alertMessageProviderSchema>;
export type AlertMessageKind = z.infer<typeof alertMessageKindSchema>;
export type AlertMessageSchema = z.infer<typeof alertMessageSchema>;
