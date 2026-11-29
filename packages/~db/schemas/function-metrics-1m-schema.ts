import { z } from 'zod';
import {
	FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT,
	FUNCTION_METRICS_MEASUREMENT_FORMATS,
} from '~core/constants';
import { dateSchema, environmentSchema, nonnegativeInt, textIdSchema } from './schema-primitives';

const measurementFormatSchema = z.enum(FUNCTION_METRICS_MEASUREMENT_FORMATS);

export const functionMetrics1mSchema = z.object({
	id: z.coerce.bigint(),
	project_id: textIdSchema,
	environment: environmentSchema,
	function_id: z.coerce.bigint(),
	execution_type_id: textIdSchema,
	measurement_format: measurementFormatSchema,
	bucket_start: dateSchema,
	started_calls: nonnegativeInt,
	completed_calls: nonnegativeInt,
	failed_calls: nonnegativeInt,
	duration_sample_count: nonnegativeInt,
	duration_sample_sum_us: z.number().nonnegative(),
	duration_sample_min_us: z.number().nonnegative().nullable(),
	duration_sample_max_us: z.number().nonnegative().nullable(),
	duration_histogram: z.array(nonnegativeInt).max(FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT),
	invalid_timing_count: nonnegativeInt,
});

export type FunctionMetrics1mSchema = z.infer<typeof functionMetrics1mSchema>;
export type MeasurementFormat = z.infer<typeof measurementFormatSchema>;
