import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationUsageTopupSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	stripe_checkout_session_id: z.string().min(1),
	paid_usd: z.coerce.number().positive(),
	credit_usd: z.coerce.number().positive(),
	created_at: dateSchema,
});

export type OrganizationUsageTopupSchema = z.infer<typeof organizationUsageTopupSchema>;
