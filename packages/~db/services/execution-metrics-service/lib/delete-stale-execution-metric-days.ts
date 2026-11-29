import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { db } from '../../..';
import { bytesByOrganization } from '../../organization-usage-service/lib/bytes-by-organization';
import { subtractMetricsStorageBytes } from '../../organization-usage-service/lib/subtract-metrics-storage-bytes';

export const deleteStaleExecutionMetricDays = async (input: {
	organizationIds: string[];
	archiveCutoff: Date;
}): Promise<number> => {
	if (input.organizationIds.length === 0) return 0;

	return db.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('execution_metrics_retention'))`.execute(trx);

		const deleted = await trx
			.deleteFrom(TABLES.ExecutionMetricsDaily)
			.where('bucket_start', '<', input.archiveCutoff)
			.where('project_id', 'in', (eb) =>
				eb
					.selectFrom(TABLES.Project)
					.select('id')
					.where('organization_id', 'in', input.organizationIds),
			)
			.returning([
				sql<string>`(select organization_id from project where project.id = execution_metrics_daily.project_id)`.as(
					'organization_id',
				),
				sql<number>`pg_column_size(execution_metrics_daily.*)`.as('row_bytes'),
			])
			.execute();

		await subtractMetricsStorageBytes(trx, bytesByOrganization(deleted));

		return deleted.length;
	});
};
