import { TABLES } from '~core/constants';
import { db } from '../../..';

export const loadStorageSamplePeriodStartingAt = async (
	organizationId: string,
	periodStart: Date,
): Promise<{ periodStart: Date; periodEnd: Date } | null> => {
	const row = await db
		.selectFrom(TABLES.OrganizationMetricsStorageSample)
		.select(['period_start', 'period_end'])
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('period_end', 'is not', null)
		.executeTakeFirst();

	if (!row?.period_start || !row.period_end) return null;
	return { periodStart: row.period_start, periodEnd: row.period_end };
};
