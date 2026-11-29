import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationSandboxCleanupSchema = z.object({
	boxd_machine_id: z.string().min(1),
	organization_id: textIdSchema,
	created_at: dateSchema,
});

export type OrganizationSandboxCleanupSchema = z.infer<typeof organizationSandboxCleanupSchema>;
