import { TABLES } from '~core/constants';
import { db } from '../../..';

export const listUnbilledStorageOveragePeriods = async (now = new Date()) => {
	const rows = await db
		.selectFrom(`${TABLES.OrganizationMetricsStorageSample} as sample`)
		.innerJoin(`${TABLES.Organization} as org`, 'org.id', 'sample.organization_id')
		.select([
			'sample.organization_id',
			'sample.period_start',
			'sample.period_end',
			'org.stripeCustomerId as stripe_customer_id',
		])
		.where('org.usage_exempt', '=', false)
		.where('org.stripeCustomerId', 'is not', null)
		.where('sample.period_start', 'is not', null)
		.where('sample.period_end', 'is not', null)
		.where('sample.period_end', '<=', now)
		.where(({ eb, not, exists }) =>
			not(
				exists(
					eb
						.selectFrom(`${TABLES.OrganizationMetricsStorageInvoice} as invoice`)
						.select('invoice.organization_id')
						.whereRef('invoice.organization_id', '=', 'sample.organization_id')
						.whereRef('invoice.period_start', '=', 'sample.period_start')
						.where('invoice.settled_at', 'is not', null),
				),
			),
		)
		.groupBy([
			'sample.organization_id',
			'sample.period_start',
			'sample.period_end',
			'org.stripeCustomerId',
		])
		.execute();

	return rows.flatMap((row) => {
		if (!row.stripe_customer_id || !row.period_start || !row.period_end) return [];
		return [
			{
				organizationId: row.organization_id,
				stripeCustomerId: row.stripe_customer_id,
				periodStart: row.period_start,
				periodEnd: row.period_end,
			},
		];
	});
};
