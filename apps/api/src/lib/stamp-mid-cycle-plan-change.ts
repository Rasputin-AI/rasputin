import type Stripe from 'stripe';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

const itemPriceId = (item: Stripe.SubscriptionItem): string | null => {
	const price = item.price;
	if (typeof price === 'string') return price;
	return price.id;
};

const priceIdsKey = (items: Stripe.SubscriptionItem[]): string =>
	items
		.map(itemPriceId)
		.filter((id): id is string => id != null)
		.toSorted()
		.join(',');

export const stampMidCyclePlanChange = async (
	event: Stripe.Event,
	contextId: string,
): Promise<void> => {
	if (event.type !== 'customer.subscription.updated') return;

	const planChangedAt = new Date(event.created * 1000);
	const stripeSubscriptionId = event.data.object.id;

	const subscription = await db
		.selectFrom(TABLES.Subscription)
		.select(['id', 'plan', 'periodStart'])
		.where('stripeSubscriptionId', '=', stripeSubscriptionId)
		.executeTakeFirst();

	if (!subscription) return;

	const previousItems = event.data.previous_attributes?.items?.data;
	const currentItems = event.data.object.items.data;
	const itemChange =
		previousItems != null &&
		priceIdsKey(currentItems) !== priceIdsKey(previousItems) &&
		currentItems[0]?.current_period_start === previousItems[0]?.current_period_start;

	const openTransition = await db
		.selectFrom(TABLES.OrganizationPlanTransition)
		.select(['from_plan', 'to_plan'])
		.where('subscription_id', '=', subscription.id)
		.where('to_plan', '=', subscription.plan)
		.where('effective_at', 'is', null)
		.executeTakeFirst();

	if (!itemChange && !openTransition) return;

	logger.info('Stamping mid-cycle subscription plan change', contextId, {
		stripeSubscriptionId,
		planChangedAt,
	});

	await db
		.updateTable(TABLES.Subscription)
		.set({ planChangedAt })
		.where('id', '=', subscription.id)
		.execute();

	if (!subscription.periodStart) return;

	await db
		.updateTable(TABLES.OrganizationPlanTransition)
		.set({ effective_at: planChangedAt })
		.where('subscription_id', '=', subscription.id)
		.where('period_start', '=', subscription.periodStart)
		.where('to_plan', '=', subscription.plan)
		.where('effective_at', 'is', null)
		.execute();
};
