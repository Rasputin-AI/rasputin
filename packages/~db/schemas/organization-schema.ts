import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const organizationSchema = z.object({
	id: textIdSchema,
	name: z.string().min(1),
	slug: z.string().min(1),
	logo: z.string().nullable(),
	createdAt: dateSchema,
	metadata: z.string().nullable(),
	onboarding_completed_at: nullableDateSchema,
	usage_exempt: z.boolean(),
	stripeCustomerId: z.string().nullable(),
});

export type OrganizationSchema = z.infer<typeof organizationSchema>;
