import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const errorGroupSearchDocSchema = z.object({
	error_group_id: textIdSchema,
	project_id: textIdSchema,
	description: z.string().min(1),
	description_hash: z.string().min(1),
	embedding: z.array(z.number()).length(1536),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type ErrorGroupSearchDocSchema = z.infer<typeof errorGroupSearchDocSchema>;
