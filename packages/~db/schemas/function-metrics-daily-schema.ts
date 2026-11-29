import type { z } from 'zod';
import { functionMetrics1mSchema } from './function-metrics-1m-schema';
import { dateSchema } from './schema-primitives';

export const functionMetricsDailySchema = functionMetrics1mSchema.omit({ id: true }).extend({
	first_observed_at: dateSchema,
	last_observed_at: dateSchema,
});

export type FunctionMetricsDailySchema = z.infer<typeof functionMetricsDailySchema>;
