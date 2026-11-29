import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationPlanTransitionSchema = z.object({
	organization_id: textIdSchema,
	subscription_id: textIdSchema,
	from_plan: z.string().min(1),
	to_plan: z.string().min(1),
	period_start: dateSchema,
	period_end: dateSchema,
	detected_at: dateSchema,
	effective_at: dateSchema.nullable(),
});

export type OrganizationPlanTransitionSchema = z.infer<typeof organizationPlanTransitionSchema>;
