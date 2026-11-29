import Stripe from 'stripe';
import { STORAGE_OVERAGE_METADATA_TYPE } from '~core/constants';
import { logger } from '~core/logger';
import { OrganizationUsage } from '~db/services';
import { collectStorageOverageInvoice } from './collect-storage-overage-invoice';
import { findStorageOverageInvoice } from './find-storage-overage-invoice';
import { getStripeClient } from './init-stripe-client';
import {
	attachStorageOverageInvoiceItem,
	createStorageOverageInvoiceItem,
	findStorageOverageInvoiceItem,
	overageItemMetadata,
} from './storage-overage-invoice-item';

const invoiceIdOfItem = (item: Stripe.InvoiceItem) => {
	if (typeof item.invoice === 'string') return item.invoice;
	return item.invoice?.id ?? null;
};

const invoiceIsNoLongerEditable = (error: unknown) => {
	if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) return false;
	const message = error.message.toLowerCase();
	return (
		message.includes('draft') || message.includes('no longer') || message.includes('finalized')
	);
};

const isMissingStripeResource = (error: unknown) =>
	error instanceof Stripe.errors.StripeInvalidRequestError && error.code === 'resource_missing';

const retrieveInvoice = async (invoiceId: string | null | undefined) => {
	if (!invoiceId) return null;
	try {
		return await getStripeClient().invoices.retrieve(invoiceId);
	} catch (error) {
		if (isMissingStripeResource(error)) return null;
		throw error;
	}
};

const billingReasonOf = (invoice: Stripe.Invoice | null) => invoice?.billing_reason ?? null;

export const billStorageOveragePeriod = async (input: {
	organizationId: string;
	stripeCustomerId: string;
	periodStart: Date;
	periodEnd: Date;
	stripeInvoiceId?: string;
	contextId: string;
}): Promise<void> => {
	const amountCents = await OrganizationUsage.storageOverageInvoiceAmountCents(
		input.organizationId,
		input.periodStart,
		input.periodEnd,
	);

	const claimed = await OrganizationUsage.claimStorageOverageInvoice(
		input.organizationId,
		input.periodStart,
		input.periodEnd,
		amountCents,
	);

	if (!claimed) return;

	const billingPeriod = await OrganizationUsage.getEntitledBillingPeriod(input.organizationId);
	const entitledPeriodStart = billingPeriod?.periodStart?.getTime();

	const awaitingRenewalInvoice =
		billingPeriod?.entitled === true &&
		(entitledPeriodStart === claimed.periodStart.getTime() ||
			entitledPeriodStart === claimed.periodEnd.getTime());

	const existingItem =
		(await findStorageOverageInvoiceItem(
			input.stripeCustomerId,
			input.organizationId,
			claimed.periodStart,
		)) ?? null;

	const knownInvoiceId =
		input.stripeInvoiceId ??
		claimed.stripeInvoiceId ??
		(existingItem ? invoiceIdOfItem(existingItem) : null) ??
		(
			await findStorageOverageInvoice(
				input.stripeCustomerId,
				input.organizationId,
				claimed.periodStart,
			)
		)?.id ??
		null;

	let invoice = await retrieveInvoice(knownInvoiceId);
	let item = existingItem;
	let ownedInvoiceId: string | undefined;

	const itemInput = {
		stripeCustomerId: input.stripeCustomerId,
		organizationId: input.organizationId,
		amountCents: claimed.amountCents,
		periodStart: claimed.periodStart,
		periodEnd: claimed.periodEnd,
	};

	if (!item) {
		try {
			item = await createStorageOverageInvoiceItem({
				...itemInput,
				stripeInvoiceId: invoice?.status === 'draft' ? invoice.id : undefined,
			});
		} catch (error) {
			if (!invoice || !invoiceIsNoLongerEditable(error)) throw error;

			item = await createStorageOverageInvoiceItem({
				...itemInput,
				idempotencySuffix: 'pending',
			});
			invoice = null;

			logger.warning(
				'Attached metrics storage overage as a pending item after the draft invoice closed',
				input.contextId,
				{ organizationId: input.organizationId, stripeInvoiceId: knownInvoiceId },
			);
		}
	} else if (!invoiceIdOfItem(item) && invoice?.status === 'draft') {
		try {
			item = await attachStorageOverageInvoiceItem(item.id, invoice.id);
		} catch (error) {
			if (!invoiceIsNoLongerEditable(error)) throw error;
			invoice = null;
		}
	}

	await OrganizationUsage.recordStorageOverageStripeInvoiceItem(
		input.organizationId,
		claimed.periodStart,
		item.id,
	);

	let attachedInvoiceId = invoiceIdOfItem(item);
	if (attachedInvoiceId) {
		invoice =
			invoice?.id === attachedInvoiceId ? invoice : await retrieveInvoice(attachedInvoiceId);
		if (invoice) {
			await OrganizationUsage.recordStorageOverageStripeInvoice(
				input.organizationId,
				claimed.periodStart,
				attachedInvoiceId,
			);
		} else {
			attachedInvoiceId = null;
		}
	}

	const needsFinalCollection =
		billingReasonOf(invoice) === 'subscription_cancel' || !awaitingRenewalInvoice;

	if (!attachedInvoiceId && needsFinalCollection) {
		const created = await getStripeClient().invoices.create(
			{
				customer: input.stripeCustomerId,
				auto_advance: false,
				collection_method: 'charge_automatically',
				pending_invoice_items_behavior: 'exclude',
				metadata: overageItemMetadata(input.organizationId, claimed.periodStart),
			},
			{
				idempotencyKey: `storage-overage-invoice:${input.organizationId}:${claimed.periodStart.toISOString()}`,
			},
		);
		ownedInvoiceId = created.id;
		invoice = created;
		item = await attachStorageOverageInvoiceItem(item.id, created.id);
		attachedInvoiceId = created.id;
		await OrganizationUsage.recordStorageOverageStripeInvoice(
			input.organizationId,
			claimed.periodStart,
			created.id,
		);
	}

	if (!attachedInvoiceId || !invoice) return;

	const shouldCollect =
		invoice?.status === 'draft' &&
		(ownedInvoiceId === attachedInvoiceId ||
			billingReasonOf(invoice) === 'subscription_cancel' ||
			invoice.metadata?.type === STORAGE_OVERAGE_METADATA_TYPE);

	if (shouldCollect) await collectStorageOverageInvoice(attachedInvoiceId);

	await OrganizationUsage.completeStorageOverageInvoice(
		input.organizationId,
		claimed.periodStart,
		item.id,
	);
};
