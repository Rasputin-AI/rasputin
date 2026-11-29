import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const projectApiKeySchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	api_key_hash: z.string().min(1),
	name: z.string().min(1),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type ProjectApiKeySchema = z.infer<typeof projectApiKeySchema>;
