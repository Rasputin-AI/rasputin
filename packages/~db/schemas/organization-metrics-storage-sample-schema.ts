import { z } from 'zod';
import { dateSchema, nonnegativeInt, nullableDateSchema, textIdSchema } from './schema-primitives';

const organizationMetricsStorageSampleSchema = z.object({
	organization_id: textIdSchema,
	sampled_at: dateSchema,
	used_bytes: nonnegativeInt,
	included_bytes: nonnegativeInt,
	plan: z.string().min(1),
	period_start: nullableDateSchema,
	period_end: nullableDateSchema,
	spend_limit_usd: z.coerce.number().nonnegative().nullable(),
});

export type OrganizationMetricsStorageSampleSchema = z.infer<
	typeof organizationMetricsStorageSampleSchema
>;
