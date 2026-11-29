import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const projectDsnSchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	public_key: z.string().min(1),
	created_at: dateSchema,
	updated_at: dateSchema,
});

export type ProjectDsnSchema = z.infer<typeof projectDsnSchema>;
