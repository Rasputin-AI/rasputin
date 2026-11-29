import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const sourceFileSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	project_id: textIdSchema,
	release: z.string().min(1),
	path: z.string().min(1),
	content: z.string().nullable(),
	fetched_at: dateSchema,
	expires_at: dateSchema,
	created_at: dateSchema,
});

export type SourceFileSchema = z.infer<typeof sourceFileSchema>;
