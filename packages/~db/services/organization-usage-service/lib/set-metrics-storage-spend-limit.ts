import { TABLES } from '~core/constants';
import { capStorageOverageUsd, storageCapBytes, storageOverageUsdForPeriod } from '~core/lib';
import { db } from '../../..';
import { loadOrganizationPlan } from './load-organization-plan';

type SetMetricsStorageSpendLimitResult =
	| { ok: true; spendLimitUsd: number | null }
	| { ok: false; error: 'not_found' | 'exempt' | 'not_paid' }
	| { ok: false; error: 'below_incurred'; minSpendLimitUsd: number };

export const setMetricsStorageSpendLimit = async (
	organizationId: string,
	spendLimitUsd: number | null,
): Promise<SetMetricsStorageSpendLimitResult> => {
	const normalized = spendLimitUsd == null ? null : Math.round(spendLimitUsd * 100) / 100;

	return db.transaction().execute(async (trx) => {
		const resolved = await loadOrganizationPlan(trx, organizationId);
		if (!resolved) return { ok: false, error: 'not_found' };
		if (resolved.usageExempt) return { ok: false, error: 'exempt' };
		if (!resolved.entitled) return { ok: false, error: 'not_paid' };

		const periodStart = resolved.subscription?.periodStart;
		const periodEnd = resolved.subscription?.periodEnd;
		if (normalized != null && periodStart && periodEnd) {
			const samples = await trx
				.selectFrom(TABLES.OrganizationMetricsStorageSample)
				.select(['used_bytes', 'included_bytes', 'spend_limit_usd', 'sampled_at'])
				.where('organization_id', '=', organizationId)
				.where('period_start', '=', periodStart)
				.where('period_end', '=', periodEnd)
				.where('sampled_at', '>=', periodStart)
				.where('sampled_at', '<', periodEnd)
				.orderBy('sampled_at', 'asc')
				.execute();

			const lastSample = samples.at(-1);
			const incurredUsd = capStorageOverageUsd(
				storageOverageUsdForPeriod(
					samples.map((sample) => ({
						usedBytes: Number(sample.used_bytes),
						includedBytes: Number(sample.included_bytes),
					})),
					periodStart,
					periodEnd,
				),
				lastSample?.spend_limit_usd == null ? null : Number(lastSample.spend_limit_usd),
			);

			if (normalized < incurredUsd) {
				return { ok: false, error: 'below_incurred', minSpendLimitUsd: incurredUsd };
			}
		}

		const updated = await trx
			.updateTable(TABLES.OrganizationBillingSettings)
			.set({ metrics_storage_spend_limit_usd: normalized })
			.where('organization_id', '=', organizationId)
			.executeTakeFirst();

		if (Number(updated.numUpdatedRows) === 0) return { ok: false, error: 'not_found' };

		const storage = await trx
			.selectFrom(TABLES.OrganizationMetricsStorage)
			.select('used_bytes')
			.where('organization_id', '=', organizationId)
			.forUpdate()
			.executeTakeFirst();

		if (storage) {
			const cap = storageCapBytes({
				includedBytes: resolved.plan.includedMetricsBytes,
				entitled: resolved.entitled,
				spendLimitUsd: normalized,
			});

			const usedBytes = Number(storage.used_bytes);

			await trx
				.updateTable(TABLES.OrganizationMetricsStorage)
				.set({ paused_at: cap != null && usedBytes >= cap ? new Date() : null })
				.where('organization_id', '=', organizationId)
				.execute();
		}

		return { ok: true, spendLimitUsd: normalized };
	});
};
