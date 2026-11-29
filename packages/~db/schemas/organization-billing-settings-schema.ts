import { z } from 'zod';
import { textIdSchema } from './schema-primitives';

const organizationBillingSettingsSchema = z.object({
	organization_id: textIdSchema,
	metrics_storage_spend_limit_usd: z.coerce.number().nonnegative().nullable(),
});

export type OrganizationBillingSettingsSchema = z.infer<typeof organizationBillingSettingsSchema>;
