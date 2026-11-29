import type { Transaction } from 'kysely';
import { utcMonthStart } from '~utils/date';
import type { DB } from '../../..';
import { loadOrganizationPlan } from './load-organization-plan';

export const loadEntitledPeriodStart = async (
	trx: Transaction<DB>,
	organizationId: string,
	now: Date,
): Promise<Date> => {
	const resolved = await loadOrganizationPlan(trx, organizationId);
	const periodStart = resolved?.subscription?.periodStart;
	if (resolved?.entitled && periodStart) return periodStart;
	return utcMonthStart(now);
};
