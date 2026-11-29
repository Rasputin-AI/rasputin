import type { MeasurementFormat } from '~db/schemas/function-metrics-1m-schema';
import type { FunctionMetricsDeclaration } from '~db/schemas/function-metrics-declaration-schema';
import type { Environment } from '~db/schemas/schema-primitives';
import { fieldNames } from '~utils/field-names';
import { valuesOf } from '~utils/values-of';
import type { FUNCTION_METRICS_SCHEMA_VERSION } from '../../constants';

export type FunctionMetricsExecutionType = {
	execution_key: string;
};

export const FUNCTION_METRICS_EXECUTION_TYPE_FIELDS = fieldNames<FunctionMetricsExecutionType>({
	execution_key: true,
});

/**
 * started_calls counts entries. completed_calls counts each return, throw, or
 * Promise settlement once. failed_calls counts only that boundary failure.
 * Completion can fall in a later minute than entry.
 *
 * timing_full_v1 times every completion: duration_sample_count +
 * invalid_timing_count equals completed_calls. timing_sampled_v1 may leave
 * completions unmeasured; that gap is not invalid_timing_count. Call counts
 * are never sampled.
 */
export type FunctionMetricsMinute = {
	function_index: number;
	execution_type_index: number;
	bucket_start: string;
	started_calls: number;
	completed_calls: number;
	failed_calls: number;
	duration_sample_count: number;
	duration_sample_sum_us: number;
	duration_sample_min_us: number | null;
	duration_sample_max_us: number | null;
	duration_histogram: Array<[number, number]>;
	invalid_timing_count: number;
};

export const FUNCTION_METRICS_MINUTE_FIELDS = fieldNames<FunctionMetricsMinute>({
	function_index: true,
	execution_type_index: true,
	bucket_start: true,
	started_calls: true,
	completed_calls: true,
	failed_calls: true,
	duration_sample_count: true,
	duration_sample_sum_us: true,
	duration_sample_min_us: true,
	duration_sample_max_us: true,
	duration_histogram: true,
	invalid_timing_count: true,
});

export type FunctionMetricsCoverage = {
	covered_bucket_starts: string[];
	skipped_unresolved_execution_type: number;
	dropped_active_series: number;
	dropped_byte_budget: number;
	dropped_queue_budget: number;
	dropped_late_completion: number;
	dropped_unexportable: number;
};

export type FunctionMetricsCoverageCounter = Exclude<
	keyof FunctionMetricsCoverage,
	'covered_bucket_starts'
>;

export const FUNCTION_METRICS_COVERAGE_COUNTERS = valuesOf<FunctionMetricsCoverageCounter>()([
	'skipped_unresolved_execution_type',
	'dropped_active_series',
	'dropped_byte_budget',
	'dropped_queue_budget',
	'dropped_late_completion',
	'dropped_unexportable',
]);

export const FUNCTION_METRICS_COVERAGE_FIELDS = fieldNames<FunctionMetricsCoverage>({
	covered_bucket_starts: true,
	skipped_unresolved_execution_type: true,
	dropped_active_series: true,
	dropped_byte_budget: true,
	dropped_queue_budget: true,
	dropped_late_completion: true,
	dropped_unexportable: true,
});

export type FunctionMetricsBatch = {
	schema_version: typeof FUNCTION_METRICS_SCHEMA_VERSION;
	measurement_format: MeasurementFormat;
	producer_id: string;
	batch_id: string;
	environment: Environment;
	release: string;
	functions: FunctionMetricsDeclaration[];
	execution_types: FunctionMetricsExecutionType[];
	minutes: FunctionMetricsMinute[];
	coverage: FunctionMetricsCoverage;
};

export const FUNCTION_METRICS_BATCH_FIELDS = fieldNames<FunctionMetricsBatch>({
	schema_version: true,
	measurement_format: true,
	producer_id: true,
	batch_id: true,
	environment: true,
	release: true,
	functions: true,
	execution_types: true,
	minutes: true,
	coverage: true,
});
