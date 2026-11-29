import type Stripe from 'stripe';
import { getStripeClient } from './init-stripe-client';

const subscriptionIdOf = (invoice: Stripe.Invoice) => {
	const subscription = invoice.parent?.subscription_details?.subscription;
	if (typeof subscription === 'string') return subscription;
	return subscription?.id ?? null;
};

export const findCanceledSubscriptionDraft = async (
	stripeCustomerId: string,
	subscriptionId: string,
): Promise<Stripe.Invoice | null> => {
	for await (const invoice of getStripeClient().invoices.list({
		customer: stripeCustomerId,
		status: 'draft',
		limit: 100,
	})) {
		if (
			invoice.billing_reason === 'subscription_cancel' &&
			subscriptionIdOf(invoice) === subscriptionId
		) {
			return invoice;
		}
	}

	return null;
};
