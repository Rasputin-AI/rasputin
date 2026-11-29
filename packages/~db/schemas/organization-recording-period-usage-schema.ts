import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationRecordingPeriodUsageSchema = z.object({
	organization_id: textIdSchema,
	period_start: dateSchema,
	captured_count: z.coerce.number().int().nonnegative(),
});

export type OrganizationRecordingPeriodUsageSchema = z.infer<
	typeof organizationRecordingPeriodUsageSchema
>;
