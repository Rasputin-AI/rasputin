import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const errorGroupRefSchema = z.object({
	grouping_ref: z.string().uuid(),
	error_group_id: textIdSchema,
	project_id: textIdSchema,
	expires_at: dateSchema,
	created_at: dateSchema,
});

export type ErrorGroupRefSchema = z.infer<typeof errorGroupRefSchema>;
