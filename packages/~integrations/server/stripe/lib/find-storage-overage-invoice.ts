import type Stripe from 'stripe';
import { STORAGE_OVERAGE_METADATA_TYPE } from '~core/constants';
import { getStripeClient } from './init-stripe-client';

const isOverageInvoice = (
	invoice: Stripe.Invoice,
	organizationId: string,
	periodStart: Date,
): boolean =>
	invoice.metadata?.type === STORAGE_OVERAGE_METADATA_TYPE &&
	invoice.metadata.organizationId === organizationId &&
	invoice.metadata.periodStart === periodStart.toISOString();

export const findStorageOverageInvoice = async (
	stripeCustomerId: string,
	organizationId: string,
	periodStart: Date,
): Promise<Stripe.Invoice | null> => {
	for await (const invoice of getStripeClient().invoices.list({
		customer: stripeCustomerId,
		limit: 100,
	})) {
		if (isOverageInvoice(invoice, organizationId, periodStart)) return invoice;
	}

	return null;
};
