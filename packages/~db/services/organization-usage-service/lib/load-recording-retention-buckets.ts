import type { Transaction } from 'kysely';
import { MS_PER_DAY } from '~core/constants';
import type { DB } from '../../..';
import { loadOrganizationPlans } from './load-organization-plans';

const cutoffFromDays = (now: Date, days: number) => new Date(now.getTime() - days * MS_PER_DAY);

export const loadRecordingRetentionBuckets = async (trx: Transaction<DB>, now = new Date()) => {
	const plans = await loadOrganizationPlans(trx);
	const byDays = new Map<number, string[]>();

	for (const [organizationId, resolved] of plans) {
		const days = resolved.plan.recordingRetentionDays;
		const ids = byDays.get(days) ?? [];
		ids.push(organizationId);
		byDays.set(days, ids);
	}

	return [...byDays.entries()].map(([days, organizationIds]) => ({
		organizationIds,
		cutoff: cutoffFromDays(now, days),
	}));
};
