import { TABLES } from '~core/constants';
import { capStorageOverageUsd, storageCapBytes, storageOverageUsd } from '~core/lib';
import { db } from '../../..';
import { loadEntitledPeriodStart } from './load-entitled-period-start';
import { loadOrganizationPlan } from './load-organization-plan';
import { loadWallet } from './load-wallet';

export const getOrganizationUsage = async (
	organizationId: string,
	userId: string,
	contextId: string,
	now?: Date,
) => {
	return db.transaction().execute(async (trx) => {
		const [wallet, member, resolved, storage, settings] = await Promise.all([
			loadWallet(trx, organizationId, contextId, now),
			trx
				.selectFrom(TABLES.Member)
				.select('role')
				.where('organizationId', '=', organizationId)
				.where('userId', '=', userId)
				.executeTakeFirst(),
			loadOrganizationPlan(trx, organizationId),
			trx
				.selectFrom(TABLES.OrganizationMetricsStorage)
				.select(['used_bytes', 'paused_at'])
				.where('organization_id', '=', organizationId)
				.executeTakeFirst(),
			trx
				.selectFrom(TABLES.OrganizationBillingSettings)
				.select('metrics_storage_spend_limit_usd')
				.where('organization_id', '=', organizationId)
				.executeTakeFirst(),
		]);

		if (!wallet || !resolved) return null;

		const periodStart = await loadEntitledPeriodStart(trx, organizationId, now ?? new Date());

		const recordings = await trx
			.selectFrom(TABLES.OrganizationRecordingPeriodUsage)
			.select('captured_count')
			.where('organization_id', '=', organizationId)
			.where('period_start', '=', periodStart)
			.executeTakeFirst();

		const storageUsedBytes = Number(storage?.used_bytes ?? 0);

		const storageSpendLimitUsd =
			settings?.metrics_storage_spend_limit_usd == null
				? null
				: Number(settings.metrics_storage_spend_limit_usd);

		const storageCap = storageCapBytes({
			includedBytes: resolved.plan.includedMetricsBytes,
			entitled: resolved.entitled,
			spendLimitUsd: storageSpendLimitUsd,
		});

		const storageEstimatedOverageUsd =
			resolved.usageExempt || !resolved.entitled
				? 0
				: capStorageOverageUsd(
						storageOverageUsd([
							{
								usedBytes: storageUsedBytes,
								includedBytes: resolved.plan.includedMetricsBytes,
							},
						]),
						storageSpendLimitUsd,
					);

		return {
			...wallet,
			canManageBilling: member ? member.role === 'owner' || member.role === 'admin' : false,
			storageUsedBytes,
			storageIncludedBytes: resolved.plan.includedMetricsBytes,
			storagePaused:
				storageCap != null && (storage?.paused_at != null || storageUsedBytes >= storageCap),
			storageSpendLimitUsd,
			storageEstimatedOverageUsd,
			recordingsCaptured: recordings?.captured_count ?? 0,
			recordingQuota: resolved.usageExempt ? null : resolved.plan.recordingQuotaPerPeriod,
			metricsMinuteRetentionDays: resolved.plan.metricsMinuteRetentionDays,
			metricsDailyRetentionDays: resolved.plan.metricsDailyRetentionDays,
			recordingRetentionDays: resolved.plan.recordingRetentionDays,
		};
	});
};
