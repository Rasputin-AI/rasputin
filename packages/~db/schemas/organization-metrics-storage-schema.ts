import { z } from 'zod';
import { nonnegativeInt, nullableDateSchema, textIdSchema } from './schema-primitives';

const organizationMetricsStorageSchema = z.object({
	organization_id: textIdSchema,
	used_bytes: nonnegativeInt,
	paused_at: nullableDateSchema,
});

export type OrganizationMetricsStorageSchema = z.infer<typeof organizationMetricsStorageSchema>;
