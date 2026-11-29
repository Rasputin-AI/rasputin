import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { storageCapBytes } from '~core/lib';
import type { DB } from '../../..';
import { loadOrganizationPlan } from './load-organization-plan';

export const adjustMetricsStorageBytes = async (
	trx: Transaction<DB>,
	organizationId: string,
	deltaBytes: number,
): Promise<void> => {
	if (deltaBytes === 0) return;

	const storage = await trx
		.selectFrom(TABLES.OrganizationMetricsStorage)
		.select('used_bytes')
		.where('organization_id', '=', organizationId)
		.forUpdate()
		.executeTakeFirst();

	if (!storage) return;

	const usedBytes = Math.max(0, Number(storage.used_bytes) + deltaBytes);
	const resolved = await loadOrganizationPlan(trx, organizationId);

	const settings = await trx
		.selectFrom(TABLES.OrganizationBillingSettings)
		.select('metrics_storage_spend_limit_usd')
		.where('organization_id', '=', organizationId)
		.executeTakeFirst();

	const cap =
		resolved && !resolved.usageExempt
			? storageCapBytes({
					includedBytes: resolved.plan.includedMetricsBytes,
					entitled: resolved.entitled,
					spendLimitUsd: settings?.metrics_storage_spend_limit_usd ?? null,
				})
			: null;

	await trx
		.updateTable(TABLES.OrganizationMetricsStorage)
		.set({
			used_bytes: sql`greatest(0, used_bytes + ${deltaBytes})`,
			paused_at: cap != null && usedBytes >= cap ? new Date() : null,
		})
		.where('organization_id', '=', organizationId)
		.execute();
};
