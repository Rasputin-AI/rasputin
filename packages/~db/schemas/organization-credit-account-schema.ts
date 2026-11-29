import { z } from 'zod';
import { nullableDateSchema, textIdSchema } from './schema-primitives';

const organizationCreditAccountSchema = z.object({
	organization_id: textIdSchema,
	included_available_usd: z.coerce.number().nonnegative(),
	purchased_available_usd: z.coerce.number().nonnegative(),
	included_period_start: nullableDateSchema,
});

export type OrganizationCreditAccountSchema = z.infer<typeof organizationCreditAccountSchema>;
