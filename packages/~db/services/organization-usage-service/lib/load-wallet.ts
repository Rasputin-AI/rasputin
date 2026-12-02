import type { Transaction } from 'kysely';
import { BILLABLE_LLM_USAGE_KINDS, TABLES } from '~core/constants';
import { resolveBillingPlan } from '~core/lib';
import { logger } from '~core/logger';
import { utcMonthEnd, utcMonthStart } from '~utils/date';
import type { DB } from '../../..';
import { OrganizationLlmUsage } from '../../organization-llm-usage-service';
import type { OrganizationWallet } from './compute-wallet';
import { grantIncludedPeriod } from './grant-included-period';
import { loadEffectiveSubscription } from './load-effective-subscription';
import { usageExempt } from './usage-exempt';

type LoadedWallet = OrganizationWallet & {
	periodStart: Date;
	periodEnd: Date;
	cancelAtPeriodEnd: boolean;
	stripeSubscriptionId: string | null;
	stripeScheduleId: string | null;
};

const spendForKind = (
	rows: { usage_kind: string; cost_usd: number }[],
	kind: 'investigation' | 'conversation',
): number => rows.find((row) => row.usage_kind === kind)?.cost_usd ?? 0;

export const loadWallet = async (
	trx: Transaction<DB>,
	organizationId: string,
	contextId: string,
	now?: Date,
): Promise<LoadedWallet | null> => {
	logger.info('Loading organization usage wallet', contextId, { organizationId });

	await grantIncludedPeriod(trx, organizationId, now);

	const organization = await trx
		.selectFrom(TABLES.Organization)
		.select('usage_exempt')
		.where('id', '=', organizationId)
		.executeTakeFirst();

	if (!organization) return null;

	const subscription = await loadEffectiveSubscription(trx, organizationId);
	const exempt = usageExempt(organization.usage_exempt);

	const resolved = resolveBillingPlan({
		usageExempt: exempt,
		plan: subscription?.plan ?? null,
		subscriptionStatus: subscription?.status ?? null,
	});

	const clock = now ?? new Date();
	const window =
		resolved.entitled && subscription?.periodStart && subscription.periodEnd
			? { from: subscription.periodStart, to: subscription.periodEnd }
			: { from: utcMonthStart(clock), to: utcMonthEnd(clock) };

	const [account, topupRow, spendRows, sandboxRow] = await Promise.all([
		trx
			.selectFrom(TABLES.OrganizationCreditAccount)
			.select(['included_available_usd', 'purchased_available_usd'])
			.where('organization_id', '=', organizationId)
			.executeTakeFirst(),
		trx
			.selectFrom(TABLES.OrganizationUsageTopup)
			.select((eb) => eb.fn.sum('credit_usd').as('credit_usd'))
			.where('organization_id', '=', organizationId)
			.where('created_at', '>=', window.from)
			.where('created_at', '<', window.to)
			.executeTakeFirst(),
		OrganizationLlmUsage.getOrgSpendByKind(organizationId, window, contextId, {
			usageKinds: BILLABLE_LLM_USAGE_KINDS,
		}),
		trx
			.selectFrom(TABLES.OrganizationSandboxUsage)
			.select((eb) => eb.fn.sum('cost_usd').as('cost_usd'))
			.where('organization_id', '=', organizationId)
			.where('window_end', '>', window.from)
			.where('window_end', '<=', window.to)
			.executeTakeFirst(),
	]);

	const includedAvailableUsd = Number(account?.included_available_usd ?? 0);
	const purchasedAvailableUsd = Number(account?.purchased_available_usd ?? 0);
	const investigationUsd = spendForKind(spendRows, 'investigation');
	const conversationUsd = spendForKind(spendRows, 'conversation');
	const sandboxUsd = Number(sandboxRow?.cost_usd ?? 0);
	const spentUsd = investigationUsd + conversationUsd + sandboxUsd;
	const remainingUsd = includedAvailableUsd + purchasedAvailableUsd;

	return {
		usageExempt: exempt,
		entitled: resolved.entitled,
		plan: resolved.plan.name,
		subscriptionStatus: subscription?.status ?? null,
		includedUsd: resolved.plan.includedUsageUsd,
		topupUsd: Number(topupRow?.credit_usd ?? 0),
		investigationUsd,
		conversationUsd,
		sandboxUsd,
		spentUsd,
		remainingUsd,
		includedAvailableUsd,
		purchasedAvailableUsd,
		periodStart: window.from,
		periodEnd: window.to,
		cancelAtPeriodEnd: Boolean(subscription?.cancelAtPeriodEnd || subscription?.cancelAt),
		stripeSubscriptionId: subscription?.stripeSubscriptionId ?? null,
		stripeScheduleId: subscription?.stripeScheduleId ?? null,
	};
};
