import { TABLES } from '~core/constants';
import { db } from '../../..';

export const recordStorageOverageStripeInvoice = async (
	organizationId: string,
	periodStart: Date,
	stripeInvoiceId: string,
): Promise<void> => {
	await db
		.updateTable(TABLES.OrganizationMetricsStorageInvoice)
		.set({ stripe_invoice_id: stripeInvoiceId })
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('stripe_invoice_id', 'is', null)
		.execute();
};
