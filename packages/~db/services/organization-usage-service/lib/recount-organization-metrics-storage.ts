import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { adjustMetricsStorageBytes } from './adjust-metrics-storage-bytes';

export const recountOrganizationMetricsStorage = async (
	trx: Transaction<DB>,
	organizationId: string,
): Promise<void> => {
	const storage = await trx
		.selectFrom(TABLES.OrganizationMetricsStorage)
		.select('used_bytes')
		.where('organization_id', '=', organizationId)
		.forUpdate()
		.executeTakeFirst();

	if (!storage) return;

	const functionMinutes = trx
		.selectFrom(`${TABLES.FunctionMetrics1m} as m`)
		.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
		.select((eb) =>
			eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
		)
		.where('p.organization_id', '=', organizationId);

	const functionDays = trx
		.selectFrom(`${TABLES.FunctionMetricsDaily} as m`)
		.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
		.select((eb) =>
			eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
		)
		.where('p.organization_id', '=', organizationId);

	const executionMinutes = trx
		.selectFrom(`${TABLES.ExecutionMetrics1m} as m`)
		.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
		.select((eb) =>
			eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
		)
		.where('p.organization_id', '=', organizationId);

	const executionDays = trx
		.selectFrom(`${TABLES.ExecutionMetricsDaily} as m`)
		.innerJoin(`${TABLES.Project} as p`, 'p.id', 'm.project_id')
		.select((eb) =>
			eb.fn.coalesce(eb.fn.sum<number>(sql`pg_column_size(m.*)`), eb.val(0)).as('bytes'),
		)
		.where('p.organization_id', '=', organizationId);

	const counted = await trx
		.selectFrom(
			functionMinutes
				.unionAll(functionDays)
				.unionAll(executionMinutes)
				.unionAll(executionDays)
				.as('metric_bytes'),
		)
		.select((eb) => eb.fn.coalesce(eb.fn.sum<number>('bytes'), eb.val(0)).as('bytes'))
		.executeTakeFirstOrThrow();

	await adjustMetricsStorageBytes(
		trx,
		organizationId,
		Number(counted.bytes) - Number(storage.used_bytes),
	);
};
