import { type Kysely, sql, type Transaction } from 'kysely';
import { BIGINT_MAX, FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT, TABLES } from '~core/constants';
import { addCount, addDuration } from '~core/lib/function-metrics/function-metrics-parse';
import type { DB } from '../../..';
import type { MeasurementFormat } from '../../../schemas';
import type { Environment } from '../../../schemas/schema-primitives';
import { denseHistogram } from './dense-histogram';

export type FunctionMetricMinuteMerge = {
	projectId: string;
	environment: Environment;
	functionId: bigint;
	executionTypeId: string;
	measurementFormat: MeasurementFormat;
	bucketStart: Date;
	startedCalls: bigint;
	completedCalls: bigint;
	failedCalls: bigint;
	durationSampleCount: bigint;
	durationSampleSumUs: number;
	durationSampleMinUs: number | null;
	durationSampleMaxUs: number | null;
	durationHistogram: Array<[number, number]>;
	invalidTimingCount: bigint;
};

type Executor = Kysely<DB> | Transaction<DB>;

const mergeKey = (row: FunctionMetricMinuteMerge): string =>
	[
		row.projectId,
		row.environment,
		row.functionId.toString(),
		row.executionTypeId,
		row.measurementFormat,
		row.bucketStart.toISOString(),
	].join('\0');

const addBigint = (left: bigint, right: bigint): bigint => {
	if (right > BIGINT_MAX - left) throw new Error('integer_overflow');
	return left + right;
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

const mergeSparseHistogram = (
	left: readonly (readonly [number, number])[],
	right: readonly (readonly [number, number])[],
): Array<[number, number]> => {
	const counts = new Map<number, number>();

	for (const cells of [left, right]) {
		for (const [index, count] of cells) {
			const sum = addCount(counts.get(index) ?? 0, count);
			if (sum === undefined) throw new Error('integer_overflow');
			counts.set(index, sum);
		}
	}

	return [...counts.entries()]
		.sort((leftCell, rightCell) => leftCell[0] - rightCell[0])
		.map(([index, count]): [number, number] => [index, count]);
};

const compareMerges = (
	left: FunctionMetricMinuteMerge,
	right: FunctionMetricMinuteMerge,
): number => {
	if (left.projectId !== right.projectId) return left.projectId < right.projectId ? -1 : 1;

	if (left.environment !== right.environment) {
		return left.environment < right.environment ? -1 : 1;
	}

	if (left.functionId !== right.functionId) {
		return left.functionId < right.functionId ? -1 : 1;
	}

	if (left.executionTypeId !== right.executionTypeId) {
		return left.executionTypeId < right.executionTypeId ? -1 : 1;
	}

	if (left.measurementFormat !== right.measurementFormat) {
		return left.measurementFormat < right.measurementFormat ? -1 : 1;
	}

	return left.bucketStart.getTime() - right.bucketStart.getTime();
};

const coalesceRows = (rows: readonly FunctionMetricMinuteMerge[]): FunctionMetricMinuteMerge[] => {
	const groups = new Map<string, FunctionMetricMinuteMerge>();

	for (const row of rows) {
		const key = mergeKey(row);

		const existing = groups.get(key);
		if (!existing) {
			groups.set(key, { ...row, durationHistogram: [...row.durationHistogram] });
			continue;
		}

		const durationSampleSumUs = addDuration(existing.durationSampleSumUs, row.durationSampleSumUs);
		if (durationSampleSumUs === undefined) throw new Error('integer_overflow');

		groups.set(key, {
			...existing,
			startedCalls: addBigint(existing.startedCalls, row.startedCalls),
			completedCalls: addBigint(existing.completedCalls, row.completedCalls),
			failedCalls: addBigint(existing.failedCalls, row.failedCalls),
			durationSampleCount: addBigint(existing.durationSampleCount, row.durationSampleCount),
			invalidTimingCount: addBigint(existing.invalidTimingCount, row.invalidTimingCount),
			durationSampleSumUs,
			durationSampleMinUs: mergeBound(
				existing.durationSampleMinUs,
				row.durationSampleMinUs,
				Math.min,
			),
			durationSampleMaxUs: mergeBound(
				existing.durationSampleMaxUs,
				row.durationSampleMaxUs,
				Math.max,
			),
			durationHistogram: mergeSparseHistogram(existing.durationHistogram, row.durationHistogram),
		});
	}

	return [...groups.values()].sort(compareMerges);
};

const sumRowBytes = async (
	executor: Executor,
	rows: readonly FunctionMetricMinuteMerge[],
): Promise<number> => {
	if (rows.length === 0) return 0;

	const result = await executor
		.selectFrom(TABLES.FunctionMetrics1m)
		.select(sql<string>`coalesce(sum(pg_column_size(function_metrics_1m.*)), 0)`.as('bytes'))
		.where((eb) =>
			eb.or(
				rows.map((row) =>
					eb.and([
						eb('project_id', '=', row.projectId),
						eb('environment', '=', row.environment),
						eb('function_id', '=', row.functionId.toString()),
						eb('execution_type_id', '=', row.executionTypeId),
						eb('measurement_format', '=', row.measurementFormat),
						eb('bucket_start', '=', row.bucketStart),
					]),
				),
			),
		)
		.executeTakeFirst();

	return Number(result?.bytes ?? 0);
};

export const mergeFunctionMetricMinutes = async (
	executor: Executor,
	rows: readonly FunctionMetricMinuteMerge[],
): Promise<number> => {
	if (rows.length === 0) return 0;

	const coalesced = coalesceRows(rows);
	const bytesBefore = await sumRowBytes(executor, coalesced);

	// One UPSERT per coalesced key, in sort order, so concurrent merges lock rows stably.
	for (const row of coalesced) {
		const histogram = denseHistogram(
			row.durationHistogram,
			FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT,
		);

		await executor
			.insertInto(TABLES.FunctionMetrics1m)
			.values({
				project_id: row.projectId,
				environment: row.environment,
				function_id: row.functionId.toString(),
				execution_type_id: row.executionTypeId,
				measurement_format: row.measurementFormat,
				bucket_start: row.bucketStart,
				started_calls: row.startedCalls.toString(),
				completed_calls: row.completedCalls.toString(),
				failed_calls: row.failedCalls.toString(),
				duration_sample_count: row.durationSampleCount.toString(),
				duration_sample_sum_us: row.durationSampleSumUs,
				duration_sample_min_us: row.durationSampleMinUs,
				duration_sample_max_us: row.durationSampleMaxUs,
				duration_histogram: histogram.map((cell) => cell.toString()),
				invalid_timing_count: row.invalidTimingCount.toString(),
			})
			.onConflict((conflict) =>
				conflict
					.columns([
						'project_id',
						'environment',
						'function_id',
						'execution_type_id',
						'measurement_format',
						'bucket_start',
					])
					.doUpdateSet({
						started_calls: sql`function_metrics_1m.started_calls + excluded.started_calls`,
						completed_calls: sql`function_metrics_1m.completed_calls + excluded.completed_calls`,
						failed_calls: sql`function_metrics_1m.failed_calls + excluded.failed_calls`,
						duration_sample_count: sql`function_metrics_1m.duration_sample_count + excluded.duration_sample_count`,
						duration_sample_sum_us: sql`function_metrics_1m.duration_sample_sum_us + excluded.duration_sample_sum_us`,
						duration_sample_min_us: sql`merge_function_metrics_min(function_metrics_1m.duration_sample_min_us, excluded.duration_sample_min_us)`,
						duration_sample_max_us: sql`merge_function_metrics_max(function_metrics_1m.duration_sample_max_us, excluded.duration_sample_max_us)`,
						duration_histogram: sql`merge_function_metrics_histogram(function_metrics_1m.duration_histogram, excluded.duration_histogram)`,
						invalid_timing_count: sql`function_metrics_1m.invalid_timing_count + excluded.invalid_timing_count`,
					}),
			)
			.execute();
	}

	return (await sumRowBytes(executor, coalesced)) - bytesBefore;
};
