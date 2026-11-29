import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { loadEntitledPeriodStart } from './load-entitled-period-start';
import { loadOrganizationPlan } from './load-organization-plan';

export const recordingQuotaRemaining = async (
	trx: Transaction<DB>,
	organizationId: string,
	now = new Date(),
): Promise<{ remaining: number | null; captured: number }> => {
	const resolved = await loadOrganizationPlan(trx, organizationId);
	if (!resolved || resolved.usageExempt) return { remaining: null, captured: 0 };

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

	const usage = await trx
		.selectFrom(TABLES.OrganizationRecordingPeriodUsage)
		.select('captured_count')
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.forUpdate()
		.executeTakeFirst();

	const captured = usage?.captured_count ?? 0;

	const active = await trx
		.selectFrom(TABLES.ExecutionRecordingSession)
		.select(['id', 'requested_count'])
		.where('organization_id', '=', organizationId)
		.where('status', '=', 'active')
		.where('expires_at', '>', now)
		.execute();

	const receivedBySession = new Map<string, number>();
	if (active.length > 0) {
		const receivedRows = await trx
			.selectFrom(TABLES.ExecutionRecording)
			.select(['session_id', (eb) => eb.fn.countAll<number>().as('received')])
			.where(
				'session_id',
				'in',
				active.map((session) => session.id),
			)
			.groupBy('session_id')
			.execute();

		for (const row of receivedRows) {
			receivedBySession.set(row.session_id, Number(row.received));
		}
	}

	const unfilled = active.reduce((total, session) => {
		const received = receivedBySession.get(session.id) ?? 0;
		return total + Math.max(0, session.requested_count - received);
	}, 0);

	return {
		captured,
		remaining: Math.max(0, resolved.plan.recordingQuotaPerPeriod - captured - unfilled),
	};
};
