import type Stripe from 'stripe';
import { TABLES, USAGE_TOPUP, USAGE_TOPUP_METADATA_TYPE } from '~core/constants';
import { chargeCentsFromCreditUsd } from '~core/lib';
import { logger } from '~core/logger';
import { db } from '~db';
import { OrganizationUsage } from '~db/services';

const isPaidCheckoutEvent = (
	event: Stripe.Event,
): event is
	| Stripe.CheckoutSessionCompletedEvent
	| Stripe.CheckoutSessionAsyncPaymentSucceededEvent =>
	event.type === 'checkout.session.completed' ||
	event.type === 'checkout.session.async_payment_succeeded';

export const fulfillStripeUsageTopup = async (
	event: Stripe.Event,
	contextId: string,
): Promise<void> => {
	if (!isPaidCheckoutEvent(event)) return;

	const session = event.data.object;
	if (session.mode !== 'payment') return;
	if (session.metadata?.type !== USAGE_TOPUP_METADATA_TYPE) return;
	if (session.payment_status !== 'paid') return;

	const organizationId = session.metadata.organizationId;
	if (!organizationId) {
		logger.error('Usage top-up checkout is missing organizationId', contextId, {
			checkoutSessionId: session.id,
		});
		return;
	}

	const creditUsd = Number(session.metadata.creditUsd);
	if (!Number.isFinite(creditUsd) || creditUsd < USAGE_TOPUP.minCreditUsd) {
		logger.error('Usage top-up checkout has an invalid credit amount', contextId, {
			checkoutSessionId: session.id,
			organizationId,
			creditUsd: session.metadata.creditUsd,
		});
		return;
	}

	const paidCents = session.amount_total;
	if (paidCents !== chargeCentsFromCreditUsd(creditUsd)) {
		logger.warning(
			'Usage top-up charge does not match the expected processing-fee total',
			contextId,
			{
				checkoutSessionId: session.id,
				organizationId,
				creditUsd,
				paidCents,
			},
		);
	}

	const organization = await db
		.selectFrom(TABLES.Organization)
		.select('stripeCustomerId')
		.where('id', '=', organizationId)
		.executeTakeFirst();

	if (!organization) {
		logger.error('Usage top-up checkout references an unknown organization', contextId, {
			checkoutSessionId: session.id,
			organizationId,
		});
		return;
	}

	const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;
	if (organization.stripeCustomerId && customerId && organization.stripeCustomerId !== customerId) {
		logger.error('Usage top-up checkout customer does not match the organization', contextId, {
			checkoutSessionId: session.id,
			organizationId,
		});
		return;
	}

	await OrganizationUsage.fulfillTopup(
		{
			organizationId,
			stripeCheckoutSessionId: session.id,
			paidUsd: (paidCents ?? 0) / 100,
			creditUsd,
		},
		contextId,
	);
};
