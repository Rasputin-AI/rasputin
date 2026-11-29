import { TABLES } from '~core/constants';
import { storageCapBytes } from '~core/lib';
import { db } from '../../..';
import { loadOrganizationPlan } from './load-organization-plan';

export const canPersistMetrics = async (organizationId: string): Promise<boolean> => {
	return db.transaction().execute(async (trx) => {
		const resolved = await loadOrganizationPlan(trx, organizationId);
		if (!resolved) return false;
		if (resolved.usageExempt) return true;

		const [storage, settings] = await Promise.all([
			trx
				.selectFrom(TABLES.OrganizationMetricsStorage)
				.select('used_bytes')
				.where('organization_id', '=', organizationId)
				.executeTakeFirst(),
			trx
				.selectFrom(TABLES.OrganizationBillingSettings)
				.select('metrics_storage_spend_limit_usd')
				.where('organization_id', '=', organizationId)
				.executeTakeFirst(),
		]);

		if (!storage) return true;

		const cap = storageCapBytes({
			includedBytes: resolved.plan.includedMetricsBytes,
			entitled: resolved.entitled,
			spendLimitUsd: settings?.metrics_storage_spend_limit_usd ?? null,
		});

		if (cap == null) return true;
		return Number(storage.used_bytes) < cap;
	});
};
