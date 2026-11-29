import type Stripe from 'stripe';
import { OrganizationUsage } from '~db/services';
import { unixDate } from '~utils/date';
import { billStorageOveragePeriod } from './bill-storage-overage-period';
import { findCanceledSubscriptionDraft } from './find-canceled-subscription-draft';
import { recurringSubscriptionLinePeriodStart } from './recurring-subscription-line-period-start';

const customerIdOf = (customer: string | Stripe.Customer | Stripe.DeletedCustomer | null) => {
	if (typeof customer === 'string') return customer;
	return customer?.id ?? null;
};

const canceledSubscriptionPeriodStart = (subscription: Stripe.Subscription) =>
	unixDate(subscription.items.data[0]?.current_period_start);

export const invoiceStorageOverageFromStripeEvent = async (
	event: Stripe.Event,
	contextId: string,
): Promise<void> => {
	if (event.type === 'invoice.created') {
		const invoice = event.data.object;
		if (invoice.status !== 'draft') return;
		if (
			invoice.billing_reason !== 'subscription_cycle' &&
			invoice.billing_reason !== 'subscription_cancel'
		) {
			return;
		}

		const stripeCustomerId = customerIdOf(invoice.customer);
		if (!stripeCustomerId) return;

		const organization =
			await OrganizationUsage.findOrganizationForStripeCustomer(stripeCustomerId);
		if (!organization || organization.usage_exempt) return;

		const linePeriodStart = await recurringSubscriptionLinePeriodStart(invoice);
		if (!linePeriodStart) return;

		const period =
			invoice.billing_reason === 'subscription_cycle'
				? await OrganizationUsage.loadStorageSamplePeriodEndingAt(organization.id, linePeriodStart)
				: await OrganizationUsage.loadStorageSamplePeriodStartingAt(
						organization.id,
						linePeriodStart,
					);

		if (!period) return;

		await billStorageOveragePeriod({
			organizationId: organization.id,
			stripeCustomerId,
			periodStart: period.periodStart,
			periodEnd: period.periodEnd,
			contextId,
			stripeInvoiceId: invoice.id,
		});

		return;
	}

	if (event.type !== 'customer.subscription.deleted') return;

	const stripeCustomerId = customerIdOf(event.data.object.customer);
	if (!stripeCustomerId) return;

	const organization = await OrganizationUsage.findOrganizationForStripeCustomer(stripeCustomerId);
	if (!organization || organization.usage_exempt) return;

	const periodStart = canceledSubscriptionPeriodStart(event.data.object);
	if (!periodStart) return;

	const period = await OrganizationUsage.loadStorageSamplePeriodStartingAt(
		organization.id,
		periodStart,
	);
	if (!period) return;

	const cancelDraft = await findCanceledSubscriptionDraft(stripeCustomerId, event.data.object.id);

	await billStorageOveragePeriod({
		organizationId: organization.id,
		stripeCustomerId,
		periodStart: period.periodStart,
		periodEnd: period.periodEnd,
		contextId,
		stripeInvoiceId: cancelDraft?.id,
	});
};
