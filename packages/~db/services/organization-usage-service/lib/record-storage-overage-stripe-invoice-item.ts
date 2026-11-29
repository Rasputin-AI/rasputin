import { TABLES } from '~core/constants';
import { db } from '../../..';

export const recordStorageOverageStripeInvoiceItem = async (
	organizationId: string,
	periodStart: Date,
	stripeInvoiceItemId: string,
): Promise<void> => {
	await db
		.updateTable(TABLES.OrganizationMetricsStorageInvoice)
		.set({ stripe_invoice_item_id: stripeInvoiceItemId })
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('stripe_invoice_item_id', 'is', null)
		.execute();
};
