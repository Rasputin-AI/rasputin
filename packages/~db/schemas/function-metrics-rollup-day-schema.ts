import { z } from 'zod';
import { dateSchema } from './schema-primitives';

export const functionMetricsRollupDaySchema = z.object({
	bucket_start: dateSchema,
	rolled_up_at: dateSchema,
	raw_pruned: z.boolean(),
});

export type FunctionMetricsRollupDaySchema = z.infer<typeof functionMetricsRollupDaySchema>;
