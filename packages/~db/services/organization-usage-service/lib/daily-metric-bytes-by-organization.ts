import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { adjustMetricsStorageBytes } from './adjust-metrics-storage-bytes';

type DailyMetricsTable = typeof TABLES.FunctionMetricsDaily | typeof TABLES.ExecutionMetricsDaily;

const toBytesByOrganization = (
	rows: { organization_id: string; bytes: number }[],
): Map<string, number> => new Map(rows.map((row) => [row.organization_id, Number(row.bytes)]));

export const dailyMetricBytesByOrganization = async (
	trx: Transaction<DB>,
	table: DailyMetricsTable,
	day: Date,
): Promise<Map<string, number>> => {
	if (table === TABLES.FunctionMetricsDaily) {
		const rows = await trx
			.selectFrom(`${TABLES.FunctionMetricsDaily} as m`)
			.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
			.select((eb) => [
				'p.organization_id',
				eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
			])
			.where('m.bucket_start', '=', day)
			.groupBy('p.organization_id')
			.execute();

		return toBytesByOrganization(rows);
	}

	const rows = await trx
		.selectFrom(`${TABLES.ExecutionMetricsDaily} as m`)
		.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
		.select((eb) => [
			'p.organization_id',
			eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
		])
		.where('m.bucket_start', '=', day)
		.groupBy('p.organization_id')
		.execute();

	return toBytesByOrganization(rows);
};

export const applyOrganizationStorageDeltas = async (
	trx: Transaction<DB>,
	before: Map<string, number>,
	after: Map<string, number>,
): Promise<void> => {
	const organizationIds = new Set([...before.keys(), ...after.keys()]);

	for (const organizationId of organizationIds) {
		await adjustMetricsStorageBytes(
			trx,
			organizationId,
			(after.get(organizationId) ?? 0) - (before.get(organizationId) ?? 0),
		);
	}
};
