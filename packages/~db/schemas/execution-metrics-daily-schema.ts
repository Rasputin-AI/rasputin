import type { z } from 'zod';
import { executionMetrics1mSchema } from './execution-metrics-1m-schema';
import { dateSchema } from './schema-primitives';

export const executionMetricsDailySchema = executionMetrics1mSchema.omit({ id: true }).extend({
	first_observed_at: dateSchema,
	last_observed_at: dateSchema,
});

export type ExecutionMetricsDailySchema = z.infer<typeof executionMetricsDailySchema>;
