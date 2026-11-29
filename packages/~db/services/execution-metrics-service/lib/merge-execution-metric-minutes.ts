import { sql } from 'kysely';
import { BIGINT_MAX, FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT, TABLES } from '~core/constants';
import { addCount, addDuration } from '~core/lib/function-metrics/function-metrics-parse';
import type { MeasurementFormat } from '../../../schemas';
import type { Environment } from '../../../schemas/schema-primitives';
import { denseHistogram } from '../../function-metrics-service/lib/dense-histogram';
import type { FunctionMetricsExecutor } from '../../function-metrics-service/lib/function-metrics-executor-type';

export type ExecutionMetricMinuteMerge = {
	projectId: string;
	environment: Environment;
	release: string;
	executionTypeId: string;
	measurementFormat: MeasurementFormat;
	bucketStart: Date;
	startedExecutions: bigint;
	completedExecutions: bigint;
	failedExecutions: bigint;
	durationSampleCount: bigint;
	durationSampleSumUs: number;
	durationSampleMinUs: number | null;
	durationSampleMaxUs: number | null;
	durationHistogram: Array<[number, number]>;
	invalidTimingCount: bigint;
};

const mergeKey = (row: ExecutionMetricMinuteMerge): string =>
	[
		row.projectId,
		row.environment,
		row.release,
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
	left: ExecutionMetricMinuteMerge,
	right: ExecutionMetricMinuteMerge,
): number => {
	if (left.projectId !== right.projectId) return left.projectId < right.projectId ? -1 : 1;
	if (left.environment !== right.environment) {
		return left.environment < right.environment ? -1 : 1;
	}
	if (left.release !== right.release) return left.release < right.release ? -1 : 1;
	if (left.executionTypeId !== right.executionTypeId) {
		return left.executionTypeId < right.executionTypeId ? -1 : 1;
	}
	if (left.measurementFormat !== right.measurementFormat) {
		return left.measurementFormat < right.measurementFormat ? -1 : 1;
	}
	return left.bucketStart.getTime() - right.bucketStart.getTime();
};

const coalesceRows = (
	rows: readonly ExecutionMetricMinuteMerge[],
): ExecutionMetricMinuteMerge[] => {
	const groups = new Map<string, ExecutionMetricMinuteMerge>();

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
			startedExecutions: addBigint(existing.startedExecutions, row.startedExecutions),
			completedExecutions: addBigint(existing.completedExecutions, row.completedExecutions),
			failedExecutions: addBigint(existing.failedExecutions, row.failedExecutions),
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
	trx: FunctionMetricsExecutor,
	rows: readonly ExecutionMetricMinuteMerge[],
): Promise<number> => {
	if (rows.length === 0) return 0;

	const result = await trx
		.selectFrom(TABLES.ExecutionMetrics1m)
		.select(sql<string>`coalesce(sum(pg_column_size(execution_metrics_1m.*)), 0)`.as('bytes'))
		.where((eb) =>
			eb.or(
				rows.map((row) =>
					eb.and([
						eb('project_id', '=', row.projectId),
						eb('environment', '=', row.environment),
						eb('release', '=', row.release),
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

export const mergeExecutionMetricMinutes = async (
	trx: FunctionMetricsExecutor,
	rows: readonly ExecutionMetricMinuteMerge[],
): Promise<number> => {
	if (rows.length === 0) return 0;

	const coalesced = coalesceRows(rows);
	const bytesBefore = await sumRowBytes(trx, coalesced);

	for (const row of coalesced) {
		const histogram = denseHistogram(
			row.durationHistogram,
			FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT,
		);

		await trx
			.insertInto(TABLES.ExecutionMetrics1m)
			.values({
				project_id: row.projectId,
				environment: row.environment,
				release: row.release,
				execution_type_id: row.executionTypeId,
				measurement_format: row.measurementFormat,
				bucket_start: row.bucketStart,
				started_executions: row.startedExecutions.toString(),
				completed_executions: row.completedExecutions.toString(),
				failed_executions: row.failedExecutions.toString(),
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
						'release',
						'execution_type_id',
						'measurement_format',
						'bucket_start',
					])
					.doUpdateSet({
						started_executions: sql`execution_metrics_1m.started_executions + excluded.started_executions`,
						completed_executions: sql`execution_metrics_1m.completed_executions + excluded.completed_executions`,
						failed_executions: sql`execution_metrics_1m.failed_executions + excluded.failed_executions`,
						duration_sample_count: sql`execution_metrics_1m.duration_sample_count + excluded.duration_sample_count`,
						duration_sample_sum_us: sql`execution_metrics_1m.duration_sample_sum_us + excluded.duration_sample_sum_us`,
						duration_sample_min_us: sql`merge_function_metrics_min(execution_metrics_1m.duration_sample_min_us, excluded.duration_sample_min_us)`,
						duration_sample_max_us: sql`merge_function_metrics_max(execution_metrics_1m.duration_sample_max_us, excluded.duration_sample_max_us)`,
						duration_histogram: sql`merge_function_metrics_histogram(execution_metrics_1m.duration_histogram, excluded.duration_histogram)`,
						invalid_timing_count: sql`execution_metrics_1m.invalid_timing_count + excluded.invalid_timing_count`,
					}),
			)
			.execute();
	}

	return (await sumRowBytes(trx, coalesced)) - bytesBefore;
};
