import type { Transaction } from 'kysely';
import { MS_PER_DAY } from '~core/constants';
import type { DB } from '../../..';
import { loadOrganizationPlans } from './load-organization-plans';

const cutoffFromDays = (now: Date, days: number) => new Date(now.getTime() - days * MS_PER_DAY);

export const loadMetricsRetentionBuckets = async (trx: Transaction<DB>, now = new Date()) => {
	const plans = await loadOrganizationPlans(trx);
	const byKey = new Map<string, { organizationIds: string[]; cutoff: Date; archiveCutoff: Date }>();

	for (const [organizationId, resolved] of plans) {
		const key = `${resolved.plan.metricsMinuteRetentionDays}:${resolved.plan.metricsDailyRetentionDays}`;
		const existing = byKey.get(key);
		if (existing) {
			existing.organizationIds.push(organizationId);
			continue;
		}

		byKey.set(key, {
			organizationIds: [organizationId],
			cutoff: cutoffFromDays(now, resolved.plan.metricsMinuteRetentionDays),
			archiveCutoff: cutoffFromDays(now, resolved.plan.metricsDailyRetentionDays),
		});
	}

	return [...byKey.values()];
};
