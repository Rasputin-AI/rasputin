import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const projectToolkitBindingSchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	organization_toolkit_connection_id: textIdSchema,
	created_at: dateSchema,
});

export type ProjectToolkitBindingSchema = z.infer<typeof projectToolkitBindingSchema>;
