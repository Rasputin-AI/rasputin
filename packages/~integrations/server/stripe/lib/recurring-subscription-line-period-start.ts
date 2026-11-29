import type Stripe from 'stripe';
import { unixDate } from '~utils/date';
import { getStripeClient } from './init-stripe-client';

const isRecurringSubscriptionLine = (line: Stripe.InvoiceLineItem) =>
	line.parent?.type === 'subscription_item_details' &&
	line.parent.subscription_item_details?.proration === false;

// Invoice.period_start is the item-association window, not the billed service period.
export const recurringSubscriptionLinePeriodStart = async (
	invoice: Stripe.Invoice,
): Promise<Date | null> => {
	for (const line of invoice.lines.data) {
		if (isRecurringSubscriptionLine(line)) return unixDate(line.period.start);
	}

	if (!invoice.lines.has_more) return null;

	for await (const line of getStripeClient().invoices.listLineItems(invoice.id, { limit: 100 })) {
		if (isRecurringSubscriptionLine(line)) return unixDate(line.period.start);
	}

	return null;
};
