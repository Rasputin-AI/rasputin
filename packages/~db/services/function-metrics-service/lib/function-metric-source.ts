import { type Kysely, sql } from 'kysely';
import { MS_PER_DAY, TABLES } from '~core/constants';
import { FUNCTION_TIME_WINDOWS } from '~core/constants/function-explorer';
import type { FunctionListRange } from '~core/data-types';
import type { Environment } from '../../../schemas/schema-primitives';
import type { DB } from '../../../types';

const metricColumns = [
	'metrics.project_id',
	'metrics.environment',
	'metrics.function_id',
	'metrics.execution_type_id',
	'metrics.measurement_format',
	'metrics.bucket_start',
	'metrics.started_calls',
	'metrics.completed_calls',
	'metrics.failed_calls',
	'metrics.duration_sample_count',
	'metrics.duration_sample_sum_us',
	'metrics.duration_histogram',
] as const;

// Each completed UTC day is read from exactly one tier. Unrolled days and today
// stay on minute data, so backfills can commit a day at a time without gaps.
export const functionMetricSource = (
	database: Kysely<DB>,
	input: {
		projectId: string;
		environment: Environment;
		range: FunctionListRange;
		from: Date;
		to: Date;
		executionTypeId?: string;
	},
) => {
	const { projectId, environment, range, from, to, executionTypeId } = input;
	const daily = FUNCTION_TIME_WINDOWS[range].bucketMinutes === 1440;
	const completeDayCutoff = new Date(to.getTime() - MS_PER_DAY);
	let raw = database
		.selectFrom(`${TABLES.FunctionMetrics1m} as metrics`)
		.select([...metricColumns, 'metrics.bucket_start as last_observed_at'])
		.where('metrics.project_id', '=', projectId)
		.where('metrics.environment', '=', environment)
		.where('metrics.bucket_start', '>=', from)
		.where('metrics.bucket_start', '<', to);

	if (executionTypeId) raw = raw.where('metrics.execution_type_id', '=', executionTypeId);

	if (!daily) return raw;

	raw = raw.where((eb) =>
		eb.not(
			eb.exists(
				eb
					.selectFrom(`${TABLES.FunctionMetricsRollupDay} as day`)
					.select('day.bucket_start')
					.where(
						'day.bucket_start',
						'=',
						sql<Date>`date_trunc('day', ${eb.ref('metrics.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
					)
					.where('day.bucket_start', '>=', from)
					.where('day.bucket_start', '<=', completeDayCutoff),
			),
		),
	);

	let archive = database
		.selectFrom(`${TABLES.FunctionMetricsDaily} as metrics`)
		.innerJoin(
			`${TABLES.FunctionMetricsRollupDay} as day`,
			'day.bucket_start',
			'metrics.bucket_start',
		)
		.select([...metricColumns, 'metrics.last_observed_at'])
		.where('metrics.project_id', '=', projectId)
		.where('metrics.environment', '=', environment)
		.where('metrics.bucket_start', '>=', from)
		.where('metrics.bucket_start', '<=', completeDayCutoff);

	if (executionTypeId) archive = archive.where('metrics.execution_type_id', '=', executionTypeId);

	return raw.unionAll(archive);
};
