import { z } from 'zod';
import { dateSchema, nonnegativeInt, textIdSchema } from './schema-primitives';

const organizationSandboxUsageSchema = z.object({
	id: textIdSchema,
	organization_id: textIdSchema,
	investigation_id: textIdSchema.nullable(),
	boxd_machine_id: z.string().min(1),
	window_start: dateSchema,
	window_end: dateSchema,
	cost_micro: nonnegativeInt,
	currency: z.string().min(1),
	cost_usd: z.coerce.number().nonnegative(),
});

export type OrganizationSandboxUsageSchema = z.infer<typeof organizationSandboxUsageSchema>;
