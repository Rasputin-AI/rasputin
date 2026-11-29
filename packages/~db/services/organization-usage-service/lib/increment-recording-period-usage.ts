import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { loadEntitledPeriodStart } from './load-entitled-period-start';
import { loadOrganizationPlan } from './load-organization-plan';

export const incrementRecordingPeriodUsage = async (
	trx: Transaction<DB>,
	organizationId: string,
	now: Date,
): Promise<boolean> => {
	const resolved = await loadOrganizationPlan(trx, organizationId);
	if (!resolved) return false;

	const periodStart = await loadEntitledPeriodStart(trx, organizationId, now);

	await trx
		.insertInto(TABLES.OrganizationRecordingPeriodUsage)
		.values({
			organization_id: organizationId,
			period_start: periodStart,
			captured_count: 0,
		})
		.onConflict((conflict) => conflict.columns(['organization_id', 'period_start']).doNothing())
		.execute();

	if (resolved.usageExempt) {
		await trx
			.updateTable(TABLES.OrganizationRecordingPeriodUsage)
			.set({ captured_count: sql`captured_count + 1` })
			.where('organization_id', '=', organizationId)
			.where('period_start', '=', periodStart)
			.execute();
		return true;
	}

	const updated = await trx
		.updateTable(TABLES.OrganizationRecordingPeriodUsage)
		.set({ captured_count: sql`captured_count + 1` })
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('captured_count', '<', resolved.plan.recordingQuotaPerPeriod)
		.executeTakeFirst();

	return Number(updated.numUpdatedRows) > 0;
};

export const releaseRecordingPeriodUsage = async (
	trx: Transaction<DB>,
	organizationId: string,
	now: Date,
): Promise<void> => {
	const periodStart = await loadEntitledPeriodStart(trx, organizationId, now);

	await trx
		.updateTable(TABLES.OrganizationRecordingPeriodUsage)
		.set({ captured_count: sql`GREATEST(captured_count - 1, 0)` })
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('captured_count', '>', 0)
		.execute();
};
