import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { bytesByOrganization } from '../../organization-usage-service/lib/bytes-by-organization';
import { subtractMetricsStorageBytes } from '../../organization-usage-service/lib/subtract-metrics-storage-bytes';

export const deleteStaleExecutionTypes = async (
	executor: Kysely<DB>,
	input: { cutoff: Date; limit: number },
): Promise<number> => {
	return executor.transaction().execute(async (trx) => {
		const types = await trx
			.selectFrom(TABLES.ExecutionType)
			.select('id')
			.where('last_seen_at', '<', input.cutoff)
			.orderBy('last_seen_at', 'asc')
			.orderBy('id', 'asc')
			.forUpdate()
			.limit(input.limit)
			.execute();

		if (types.length === 0) return 0;

		const ids = types.map((row) => row.id);

		const functionMinutes = await trx
			.deleteFrom(TABLES.FunctionMetrics1m)
			.where('execution_type_id', 'in', ids)
			.returning([
				sql<string>`(select organization_id from execution_types where execution_types.id = function_metrics_1m.execution_type_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(function_metrics_1m.*)`.as('row_bytes'),
			])
			.execute();

		const functionDays = await trx
			.deleteFrom(TABLES.FunctionMetricsDaily)
			.where('execution_type_id', 'in', ids)
			.returning([
				sql<string>`(select organization_id from execution_types where execution_types.id = function_metrics_daily.execution_type_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(function_metrics_daily.*)`.as('row_bytes'),
			])
			.execute();

		const executionMinutes = await trx
			.deleteFrom(TABLES.ExecutionMetrics1m)
			.where('execution_type_id', 'in', ids)
			.returning([
				sql<string>`(select organization_id from execution_types where execution_types.id = execution_metrics_1m.execution_type_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(execution_metrics_1m.*)`.as('row_bytes'),
			])
			.execute();

		const executionDays = await trx
			.deleteFrom(TABLES.ExecutionMetricsDaily)
			.where('execution_type_id', 'in', ids)
			.returning([
				sql<string>`(select organization_id from execution_types where execution_types.id = execution_metrics_daily.execution_type_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(execution_metrics_daily.*)`.as('row_bytes'),
			])
			.execute();

		await subtractMetricsStorageBytes(
			trx,
			bytesByOrganization([
				...functionMinutes,
				...functionDays,
				...executionMinutes,
				...executionDays,
			]),
		);

		const result = await trx
			.deleteFrom(TABLES.ExecutionType)
			.where('id', 'in', ids)
			.executeTakeFirst();

		return Number(result.numDeletedRows ?? 0);
	});
};
