import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { bytesByOrganization } from '../../organization-usage-service/lib/bytes-by-organization';
import { subtractMetricsStorageBytes } from '../../organization-usage-service/lib/subtract-metrics-storage-bytes';

export const deleteStaleFunctionMetrics = async (
	executor: Kysely<DB>,
	input: { ids: readonly string[]; archiveCutoff: Date },
): Promise<number> => {
	if (input.ids.length === 0) return 0;

	return executor.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('function_metrics_retention'))`.execute(trx);

		const deleted = await trx
			.deleteFrom(TABLES.FunctionMetrics1m)
			.where('id', 'in', input.ids)
			.where((eb) =>
				eb.or([
					eb('bucket_start', '<', input.archiveCutoff),
					eb.exists(
						eb
							.selectFrom(`${TABLES.FunctionMetricsRollupDay} as day`)
							.select('day.bucket_start')
							.where(
								'day.bucket_start',
								'=',
								sql<Date>`date_trunc('day', ${eb.ref('function_metrics_1m.bucket_start')} AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`,
							),
					),
				]),
			)
			.returning([
				'bucket_start',
				sql<string>`(select organization_id from project where project.id = function_metrics_1m.project_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(function_metrics_1m.*)`.as('row_bytes'),
			])
			.execute();

		const days = [...new Set(deleted.map((row) => row.bucket_start.toISOString().slice(0, 10)))];
		if (days.length > 0) {
			await trx
				.updateTable(TABLES.FunctionMetricsRollupDay)
				.set({ raw_pruned: true })
				.where(
					'bucket_start',
					'in',
					days.map((day) => new Date(`${day}T00:00:00Z`)),
				)
				.execute();
		}

		await subtractMetricsStorageBytes(trx, bytesByOrganization(deleted));

		return deleted.length;
	});
};
