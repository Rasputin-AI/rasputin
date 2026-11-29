import { z } from 'zod';
import { dateSchema, nullableDateSchema, textIdSchema } from './schema-primitives';

const modelPricingSchema = z.object({
	id: textIdSchema,
	gateway: z.string().min(1),
	provider: z.string().min(1),
	region: z.string().min(1),
	canonical_model: z.string().min(1),
	provider_model_id: z.string().min(1),
	input_per_mtok: z.coerce.number().nonnegative(),
	output_per_mtok: z.coerce.number().nonnegative(),
	cache_read_per_mtok: z.coerce.number().nonnegative(),
	cache_write_per_mtok: z.coerce.number().nonnegative(),
	effective_from: dateSchema,
	effective_to: nullableDateSchema,
	created_at: dateSchema,
});

export type ModelPricingSchema = z.infer<typeof modelPricingSchema>;
