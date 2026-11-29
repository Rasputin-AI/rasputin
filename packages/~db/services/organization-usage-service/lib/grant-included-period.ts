import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { billingPlanByName, resolveBillingPlan, roundUsd } from '~core/lib';
import { utcMonthStart } from '~utils/date';
import type { DB } from '../../..';
import { loadEffectiveSubscription } from './load-effective-subscription';
import { usageExempt } from './usage-exempt';

const periodStartForGrant = (entitled: boolean, periodStart: Date | null, now: Date): Date => {
	return entitled && periodStart ? periodStart : utcMonthStart(now);
};

export const grantIncludedPeriod = async (
	trx: Transaction<DB>,
	organizationId: string,
	now?: Date,
): Promise<void> => {
	const organization = await trx
		.selectFrom(TABLES.Organization)
		.select('usage_exempt')
		.where('id', '=', organizationId)
		.executeTakeFirst();

	if (!organization || usageExempt(organization.usage_exempt)) return;

	let account = await trx
		.selectFrom(TABLES.OrganizationCreditAccount)
		.select(['included_available_usd', 'included_period_start'])
		.where('organization_id', '=', organizationId)
		.forUpdate()
		.executeTakeFirst();

	if (!account) return;

	const subscription = await loadEffectiveSubscription(trx, organizationId);
	const resolved = resolveBillingPlan({
		usageExempt: false,
		plan: subscription?.plan ?? null,
		subscriptionStatus: subscription?.status ?? null,
	});

	const periodStart = periodStartForGrant(
		resolved.entitled,
		subscription?.periodStart ?? null,
		now ?? new Date(),
	);

	if (
		!resolved.entitled &&
		account.included_period_start &&
		utcMonthStart(account.included_period_start).getTime() > periodStart.getTime()
	) {
		return;
	}

	const transition = await trx
		.selectFrom(TABLES.OrganizationPlanTransition)
		.select(['from_plan', 'effective_at'])
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('to_plan', '=', resolved.plan.name)
		.orderBy('detected_at', 'desc')
		.executeTakeFirst();

	const effectiveAt = transition?.effective_at ?? null;

	const previousMonthly = billingPlanByName(transition?.from_plan)?.includedUsageUsd ?? null;
	const target = resolved.plan.includedUsageUsd;
	const midCycleUpgrade = previousMonthly != null && previousMonthly < target;
	const baseAmount = midCycleUpgrade ? previousMonthly : target;

	if (account.included_period_start?.getTime() !== periodStart.getTime()) {
		const leftover = Number(account.included_available_usd);
		if (leftover > 0) {
			await trx
				.insertInto(TABLES.OrganizationCreditLedger)
				.values({
					organization_id: organizationId,
					kind: 'included_expire',
					bucket: 'included',
					source: 'period',
					amount_usd: leftover,
					idempotency_key: `included_expire:${organizationId}:${periodStart.toISOString()}`,
				})
				.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
				.execute();
		}

		const granted = await trx
			.insertInto(TABLES.OrganizationCreditLedger)
			.values({
				organization_id: organizationId,
				kind: 'included_grant',
				bucket: 'included',
				source: 'period',
				amount_usd: baseAmount,
				idempotency_key: `included_grant:${organizationId}:${periodStart.toISOString()}`,
			})
			.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
			.returning('id')
			.executeTakeFirst();

		await trx
			.updateTable(TABLES.OrganizationCreditAccount)
			.set({
				included_available_usd: granted ? baseAmount : 0,
				included_period_start: periodStart,
			})
			.where('organization_id', '=', organizationId)
			.execute();

		if (!granted || baseAmount >= target) return;

		account = {
			included_available_usd: baseAmount,
			included_period_start: periodStart,
		};
	}

	if (account.included_period_start?.getTime() !== periodStart.getTime()) return;
	if (!midCycleUpgrade || previousMonthly == null) return;
	if (!effectiveAt) return;

	const granted = await trx
		.selectFrom(TABLES.OrganizationCreditLedger)
		.select((eb) => eb.fn.coalesce(eb.fn.sum<number>('amount_usd'), eb.val(0)).as('amount_usd'))
		.where('organization_id', '=', organizationId)
		.where('kind', '=', 'included_grant')
		.where('source', '=', 'period')
		.where(
			'idempotency_key',
			'like',
			`included_grant:${organizationId}:${periodStart.toISOString()}%`,
		)
		.executeTakeFirstOrThrow();

	if (Number(granted.amount_usd) >= target) return;

	const cycleEnd = subscription?.periodEnd;
	if (!cycleEnd) return;

	const cycleMs = cycleEnd.getTime() - periodStart.getTime();
	if (cycleMs <= 0) return;

	const monthlyDelta = roundUsd(target - previousMonthly);
	if (monthlyDelta <= 0) return;

	const remainingMs = Math.max(0, cycleEnd.getTime() - effectiveAt.getTime());
	const additional = roundUsd(monthlyDelta * Math.min(1, remainingMs / cycleMs));
	if (additional <= 0) return;

	const inserted = await trx
		.insertInto(TABLES.OrganizationCreditLedger)
		.values({
			organization_id: organizationId,
			kind: 'included_grant',
			bucket: 'included',
			source: 'period',
			amount_usd: additional,
			idempotency_key: `included_grant:${organizationId}:${periodStart.toISOString()}:${target}`,
		})
		.onConflict((conflict) => conflict.column('idempotency_key').doNothing())
		.returning('id')
		.executeTakeFirst();

	if (!inserted) return;

	await trx
		.updateTable(TABLES.OrganizationCreditAccount)
		.set({
			included_available_usd: sql`included_available_usd + ${additional}`,
		})
		.where('organization_id', '=', organizationId)
		.execute();
};
