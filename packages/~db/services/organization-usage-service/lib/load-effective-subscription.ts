import type { Kysely, Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { selectEffectiveSubscription } from '~core/lib';
import type { DB } from '../../..';

type QueryExecutor = Kysely<DB> | Transaction<DB>;

const SUBSCRIPTION_COLUMNS = [
	'id',
	'referenceId',
	'plan',
	'status',
	'periodStart',
	'periodEnd',
	'planChangedAt',
	'cancelAtPeriodEnd',
	'cancelAt',
	'stripeSubscriptionId',
	'stripeScheduleId',
] as const;

type EffectiveSubscription = {
	id: string;
	referenceId: string;
	plan: string;
	status: string;
	periodStart: Date | null;
	periodEnd: Date | null;
	planChangedAt: Date | null;
	cancelAtPeriodEnd: boolean | null;
	cancelAt: Date | null;
	stripeSubscriptionId: string | null;
	stripeScheduleId: string | null;
};

const groupedByOrganization = (rows: EffectiveSubscription[]) => {
	const grouped = new Map<string, EffectiveSubscription[]>();
	for (const row of rows) {
		const matching = grouped.get(row.referenceId) ?? [];
		matching.push(row);
		grouped.set(row.referenceId, matching);
	}
	return grouped;
};

export const loadEffectiveSubscription = async (
	executor: QueryExecutor,
	organizationId: string,
): Promise<EffectiveSubscription | null> => {
	const rows = await executor
		.selectFrom(TABLES.Subscription)
		.select(SUBSCRIPTION_COLUMNS)
		.where('referenceId', '=', organizationId)
		.execute();

	return selectEffectiveSubscription(rows);
};

export const loadEffectiveSubscriptions = async (
	executor: QueryExecutor,
): Promise<Map<string, EffectiveSubscription>> => {
	const rows = await executor
		.selectFrom(TABLES.Subscription)
		.select(SUBSCRIPTION_COLUMNS)
		.execute();

	const selected = new Map<string, EffectiveSubscription>();
	for (const [organizationId, matching] of groupedByOrganization(rows)) {
		const subscription = selectEffectiveSubscription(matching);
		if (subscription) selected.set(organizationId, subscription);
	}

	return selected;
};
