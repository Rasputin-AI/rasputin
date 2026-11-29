import type { MeasurementFormat } from '~db/schemas/function-metrics-1m-schema';
import type { Environment } from '~db/schemas/schema-primitives';
import { fieldNames } from '~utils/field-names';
import type { EXECUTION_METRICS_SCHEMA_VERSION } from '../../constants';
import type {
	FunctionMetricsCoverage,
	FunctionMetricsExecutionType,
} from '../function-metrics/function-metrics-wire';

/**
 * One execution scope is one execution. run() may be called many times;
 * finish() records completion once.
 *
 * started_executions uses the minute when the execution type first becomes
 * known. completed_executions, failed_executions, and duration use the minute
 * when finish() first runs. Those minutes can differ for long-running work.
 *
 * A failed execution observed an error, threw from run(), or finished with
 * HTTP status >= 500. Child-function failures are not summed.
 *
 * timing_full_v1 times every completion: duration_sample_count +
 * invalid_timing_count equals completed_executions. timing_sampled_v1 may
 * leave completions unmeasured; that gap is not invalid_timing_count.
 * Execution counts are never sampled.
 */
export type ExecutionMetricsMinute = {
	execution_type_index: number;
	bucket_start: string;
	started_executions: number;
	completed_executions: number;
	failed_executions: number;
	duration_sample_count: number;
	duration_sample_sum_us: number;
	duration_sample_min_us: number | null;
	duration_sample_max_us: number | null;
	duration_histogram: Array<[number, number]>;
	invalid_timing_count: number;
};

export const EXECUTION_METRICS_MINUTE_FIELDS = fieldNames<ExecutionMetricsMinute>({
	execution_type_index: true,
	bucket_start: true,
	started_executions: true,
	completed_executions: true,
	failed_executions: true,
	duration_sample_count: true,
	duration_sample_sum_us: true,
	duration_sample_min_us: true,
	duration_sample_max_us: true,
	duration_histogram: true,
	invalid_timing_count: true,
});

export type ExecutionMetricsBatch = {
	schema_version: typeof EXECUTION_METRICS_SCHEMA_VERSION;
	measurement_format: MeasurementFormat;
	producer_id: string;
	batch_id: string;
	environment: Environment;
	release: string;
	execution_types: FunctionMetricsExecutionType[];
	minutes: ExecutionMetricsMinute[];
	coverage: FunctionMetricsCoverage;
};

export const EXECUTION_METRICS_BATCH_FIELDS = fieldNames<ExecutionMetricsBatch>({
	schema_version: true,
	measurement_format: true,
	producer_id: true,
	batch_id: true,
	environment: true,
	release: true,
	execution_types: true,
	minutes: true,
	coverage: true,
});
