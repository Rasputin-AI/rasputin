import { z } from 'zod';
import { dateSchema } from './schema-primitives';

export const executionMetricsRollupDaySchema = z.object({
	bucket_start: dateSchema,
	rolled_up_at: dateSchema,
	raw_pruned: z.boolean(),
});

export type ExecutionMetricsRollupDaySchema = z.infer<typeof executionMetricsRollupDaySchema>;
