import { FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT } from '~core/constants';
import type { FunctionMetricSummary } from '~core/data-types';
import {
	functionMetricsQuantileBucket,
	functionMetricsQuantileDuration,
} from '~core/lib/function-metrics/function-metrics-quantile';

export type FunctionMetricTotals = {
	started_calls: string;
	completed_calls: string;
	failed_calls: string;
	duration_sample_count: string;
	duration_sample_sum_us: number;
	histogram: Record<string, string> | null;
};

// SQL sends at most one merged, bounded histogram per output bucket.
export const summarizeFunctionMetrics = (
	rows: readonly FunctionMetricTotals[],
): FunctionMetricSummary => {
	if (rows.length === 0) {
		return {
			started_calls: null,
			completed_calls: null,
			failed_calls: null,
			duration_sample_count: null,
			failure_rate: null,
			average_duration_ms: null,
			p50_duration_ms: null,
			p95_duration_ms: null,
			p50_overflow: false,
			p95_overflow: false,
		};
	}

	let started = 0n;
	let completed = 0n;
	let failed = 0n;
	let samples = 0n;
	let durationSumUs = 0;
	const histogram = Array<bigint>(FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT).fill(0n);

	for (const row of rows) {
		started += BigInt(row.started_calls);
		completed += BigInt(row.completed_calls);
		failed += BigInt(row.failed_calls);
		samples += BigInt(row.duration_sample_count);
		durationSumUs += row.duration_sample_sum_us;

		for (const [index, count] of Object.entries(row.histogram ?? {})) {
			histogram[Number(index)] = (histogram[Number(index)] ?? 0n) + BigInt(count);
		}
	}

	const p50 = functionMetricsQuantileDuration(functionMetricsQuantileBucket(histogram, 50));
	const p95 = functionMetricsQuantileDuration(functionMetricsQuantileBucket(histogram, 95));
	const averageMs = samples === 0n ? null : durationSumUs / Number(samples) / 1000;

	return {
		started_calls: started.toString(),
		completed_calls: completed.toString(),
		failed_calls: failed.toString(),
		duration_sample_count: samples.toString(),
		failure_rate: completed === 0n ? null : (Number(failed) / Number(completed)) * 100,
		average_duration_ms: averageMs !== null && Number.isFinite(averageMs) ? averageMs : null,
		p50_duration_ms: p50.duration_ms,
		p95_duration_ms: p95.duration_ms,
		p50_overflow: p50.overflow,
		p95_overflow: p95.overflow,
	};
};
