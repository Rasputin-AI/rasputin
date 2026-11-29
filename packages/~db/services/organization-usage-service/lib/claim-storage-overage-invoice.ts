import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { db } from '../../..';

export type ClaimedStorageOverageInvoice = {
	amountCents: number;
	periodStart: Date;
	periodEnd: Date;
	stripeInvoiceId: string | null;
	stripeInvoiceItemId: string | null;
};

export const claimStorageOverageInvoice = async (
	organizationId: string,
	periodStart: Date,
	periodEnd: Date,
	amountCents: number,
): Promise<ClaimedStorageOverageInvoice | null> => {
	return db.transaction().execute(async (trx) => {
		await sql`SELECT pg_advisory_xact_lock(hashtext('storage-overage-invoice'), hashtext(${organizationId}))`.execute(
			trx,
		);

		const existing = await trx
			.selectFrom(TABLES.OrganizationMetricsStorageInvoice)
			.select([
				'amount_cents',
				'period_end',
				'period_start',
				'settled_at',
				'stripe_invoice_id',
				'stripe_invoice_item_id',
			])
			.where('organization_id', '=', organizationId)
			.where('period_start', '=', periodStart)
			.forUpdate()
			.executeTakeFirst();

		if (existing?.settled_at) return null;

		if (existing) {
			return {
				amountCents: existing.amount_cents,
				periodStart: existing.period_start,
				periodEnd: existing.period_end,
				stripeInvoiceId: existing.stripe_invoice_id,
				stripeInvoiceItemId: existing.stripe_invoice_item_id,
			};
		}

		if (amountCents <= 0) return null;

		await trx
			.insertInto(TABLES.OrganizationMetricsStorageInvoice)
			.values({
				organization_id: organizationId,
				period_start: periodStart,
				period_end: periodEnd,
				amount_cents: amountCents,
			})
			.execute();

		return {
			amountCents,
			periodStart,
			periodEnd,
			stripeInvoiceId: null,
			stripeInvoiceItemId: null,
		};
	});
};
