import type Stripe from 'stripe';
import { STORAGE_OVERAGE_METADATA_TYPE } from '~core/constants';
import { getStripeClient } from './init-stripe-client';

export const overageItemMetadata = (organizationId: string, periodStart: Date) => ({
	type: STORAGE_OVERAGE_METADATA_TYPE,
	organizationId,
	periodStart: periodStart.toISOString(),
});

const isOverageItem = (
	item: Stripe.InvoiceItem,
	organizationId: string,
	periodStart: Date,
): boolean =>
	item.metadata?.type === STORAGE_OVERAGE_METADATA_TYPE &&
	item.metadata.organizationId === organizationId &&
	item.metadata.periodStart === periodStart.toISOString();

export const findStorageOverageInvoiceItem = async (
	stripeCustomerId: string,
	organizationId: string,
	periodStart: Date,
): Promise<Stripe.InvoiceItem | null> => {
	for await (const item of getStripeClient().invoiceItems.list({
		customer: stripeCustomerId,
		limit: 100,
	})) {
		if (isOverageItem(item, organizationId, periodStart)) return item;
	}

	return null;
};

export const createStorageOverageInvoiceItem = async (input: {
	stripeCustomerId: string;
	organizationId: string;
	amountCents: number;
	periodStart: Date;
	periodEnd: Date;
	stripeInvoiceId?: string;
	idempotencySuffix?: string;
}) => {
	const suffix = input.idempotencySuffix ? `:${input.idempotencySuffix}` : '';

	return getStripeClient().invoiceItems.create(
		{
			customer: input.stripeCustomerId,
			amount: input.amountCents,
			currency: 'usd',
			description: `Metrics storage overage ${input.periodStart.toISOString().slice(0, 10)}–${input.periodEnd.toISOString().slice(0, 10)}`,
			metadata: overageItemMetadata(input.organizationId, input.periodStart),
			...(input.stripeInvoiceId ? { invoice: input.stripeInvoiceId } : {}),
		},
		{
			idempotencyKey: `storage-overage:${input.organizationId}:${input.periodStart.toISOString()}${suffix}`,
		},
	);
};

export const attachStorageOverageInvoiceItem = async (itemId: string, stripeInvoiceId: string) => {
	await getStripeClient().invoices.addLines(stripeInvoiceId, {
		lines: [{ invoice_item: itemId }],
	});

	return getStripeClient().invoiceItems.retrieve(itemId);
};
