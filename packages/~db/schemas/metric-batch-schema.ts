import { z } from 'zod';
import { dateSchema, environmentSchema, textIdSchema } from './schema-primitives';

const coverageSchema = z.object({
	covered_bucket_starts: z.array(z.string()),
	skipped_unresolved_execution_type: z.number().int().nonnegative(),
	dropped_active_series: z.number().int().nonnegative(),
	dropped_byte_budget: z.number().int().nonnegative(),
	dropped_queue_budget: z.number().int().nonnegative(),
	dropped_late_completion: z.number().int().nonnegative(),
	dropped_unexportable: z.number().int().nonnegative(),
});

export const metricBatchSchema = z.object({
	project_id: textIdSchema,
	producer_id: textIdSchema,
	batch_id: textIdSchema,
	environment: environmentSchema,
	digest: z.string().regex(/^[0-9a-f]{64}$/),
	coverage: coverageSchema,
	received_at: dateSchema,
});

export type MetricBatchSchema = z.infer<typeof metricBatchSchema>;
