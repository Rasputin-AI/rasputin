import { addCount, addDuration } from '../function-metrics/function-metrics-parse';
import type { ExecutionMetricsMinute } from './execution-metrics-wire';

const mergeHistogram = (
	left: readonly (readonly [number, number])[],
	right: readonly (readonly [number, number])[],
): Array<[number, number]> | undefined => {
	const counts = new Map<number, number>();

	for (const cells of [left, right]) {
		for (const cell of cells) {
			const index = cell[0];
			const count = cell[1];
			const sum = addCount(counts.get(index) ?? 0, count);
			if (sum === undefined) return undefined;
			counts.set(index, sum);
		}
	}

	return [...counts.entries()].sort((leftCell, rightCell) => leftCell[0] - rightCell[0]);
};

const mergeBound = (
	left: number | null,
	right: number | null,
	pick: (left: number, right: number) => number,
): number | null => {
	if (left === null) return right;
	if (right === null) return left;
	return pick(left, right);
};

const copyMinute = (row: ExecutionMetricsMinute): ExecutionMetricsMinute => ({
	...row,
	duration_histogram: row.duration_histogram.map((cell) => [cell[0], cell[1]]),
});

const minuteKey = (row: ExecutionMetricsMinute): string =>
	`${row.execution_type_index}\0${row.bucket_start}`;

const compareMinutes = (left: ExecutionMetricsMinute, right: ExecutionMetricsMinute): number => {
	if (left.execution_type_index !== right.execution_type_index) {
		return left.execution_type_index - right.execution_type_index;
	}
	if (left.bucket_start < right.bucket_start) return -1;
	if (left.bucket_start > right.bucket_start) return 1;
	return 0;
};

export type CoalescedExecutionMetrics =
	| { ok: true; minutes: ExecutionMetricsMinute[] }
	| { ok: false; code: 'integer_overflow' };

/** Combine repeated minute keys. Callers still upsert once per merged key. */
export const coalesceExecutionMetrics = (
	minutes: readonly ExecutionMetricsMinute[],
): CoalescedExecutionMetrics => {
	const minuteGroups = new Map<string, ExecutionMetricsMinute>();

	for (const row of minutes) {
		const key = minuteKey(row);
		const existing = minuteGroups.get(key);
		if (!existing) {
			minuteGroups.set(key, copyMinute(row));
			continue;
		}

		const started = addCount(existing.started_executions, row.started_executions);
		const completed = addCount(existing.completed_executions, row.completed_executions);
		const failed = addCount(existing.failed_executions, row.failed_executions);
		const sampleCount = addCount(existing.duration_sample_count, row.duration_sample_count);
		const invalidTiming = addCount(existing.invalid_timing_count, row.invalid_timing_count);
		const sampleSum = addDuration(existing.duration_sample_sum_us, row.duration_sample_sum_us);
		const histogram = mergeHistogram(existing.duration_histogram, row.duration_histogram);

		if (
			started === undefined ||
			completed === undefined ||
			failed === undefined ||
			sampleCount === undefined ||
			invalidTiming === undefined ||
			sampleSum === undefined ||
			!histogram
		) {
			return { ok: false, code: 'integer_overflow' };
		}

		minuteGroups.set(key, {
			...existing,
			started_executions: started,
			completed_executions: completed,
			failed_executions: failed,
			duration_sample_count: sampleCount,
			invalid_timing_count: invalidTiming,
			duration_sample_sum_us: sampleSum,
			duration_sample_min_us: mergeBound(
				existing.duration_sample_min_us,
				row.duration_sample_min_us,
				Math.min,
			),
			duration_sample_max_us: mergeBound(
				existing.duration_sample_max_us,
				row.duration_sample_max_us,
				Math.max,
			),
			duration_histogram: histogram,
		});
	}

	return {
		ok: true,
		minutes: [...minuteGroups.values()].sort(compareMinutes),
	};
};
