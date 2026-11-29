import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const projectSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	name: z.string().min(1),
	allowed_origins: z.array(z.string()).default([]),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type ProjectSchema = z.infer<typeof projectSchema>;
