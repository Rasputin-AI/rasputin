import { FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT } from '../../constants';
import { functionMetricsHistogramUpperBoundUs } from './function-metrics-histogram';

export const functionMetricsQuantileBucket = (
	histogram: readonly bigint[],
	percentile: 50 | 95 | 99,
): number | null => {
	const total = histogram.reduce((sum, count) => sum + count, 0n);
	if (total === 0n) return null;

	const target = (total * BigInt(percentile) + 99n) / 100n;
	let cumulative = 0n;

	for (const [index, count] of histogram.entries()) {
		cumulative += count;
		if (cumulative >= target) return index;
	}

	return null;
};

export const functionMetricsQuantileDuration = (bucket: number | null) => {
	if (bucket === null) return { duration_ms: null, overflow: false };
	if (bucket === 0) return { duration_ms: 0, overflow: false };

	const overflow = bucket === FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT - 1;
	const finiteBucket = overflow ? bucket - 1 : bucket;
	const upperBound = functionMetricsHistogramUpperBoundUs(finiteBucket - 1);

	return { duration_ms: upperBound === undefined ? null : upperBound / 1000, overflow };
};
