import { getStripeClient } from './init-stripe-client';

export const collectStorageOverageInvoice = async (invoiceId: string) => {
	const stripe = getStripeClient();
	const invoice = await stripe.invoices.retrieve(invoiceId);
	if (invoice.status === 'draft') {
		await stripe.invoices.finalizeInvoice(invoiceId, { auto_advance: true });
		return;
	}

	if (invoice.status === 'open' && invoice.auto_advance === false) {
		await stripe.invoices.update(invoiceId, { auto_advance: true });
	}
};
