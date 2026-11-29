import { TABLES } from '~core/constants';
import { db } from '../../..';

export const completeStorageOverageInvoice = async (
	organizationId: string,
	periodStart: Date,
	stripeInvoiceItemId: string,
): Promise<void> => {
	await db
		.updateTable(TABLES.OrganizationMetricsStorageInvoice)
		.set({
			stripe_invoice_item_id: stripeInvoiceItemId,
			settled_at: new Date(),
		})
		.where('organization_id', '=', organizationId)
		.where('period_start', '=', periodStart)
		.where('settled_at', 'is', null)
		.execute();
};
