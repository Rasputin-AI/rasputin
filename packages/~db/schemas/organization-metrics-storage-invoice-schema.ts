import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const organizationMetricsStorageInvoiceSchema = z.object({
	organization_id: textIdSchema,
	period_start: dateSchema,
	period_end: dateSchema,
	amount_cents: z.coerce.number().int().positive(),
	stripe_invoice_item_id: z.string().min(1).nullable(),
	stripe_invoice_id: z.string().min(1).nullable(),
	settled_at: dateSchema.nullable(),
	created_at: dateSchema,
});

export type OrganizationMetricsStorageInvoiceSchema = z.infer<
	typeof organizationMetricsStorageInvoiceSchema
>;
