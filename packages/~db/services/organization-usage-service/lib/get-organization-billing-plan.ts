import { TABLES } from '~core/constants';
import { resolveBillingPlan } from '~core/lib';
import { db } from '../../..';
import { loadEffectiveSubscription } from './load-effective-subscription';
import { usageExempt } from './usage-exempt';

export const getOrganizationBillingPlan = async (organizationId: string) => {
	const [organization, subscription] = await Promise.all([
		db
			.selectFrom(TABLES.Organization)
			.select('usage_exempt')
			.where('id', '=', organizationId)
			.executeTakeFirst(),
		loadEffectiveSubscription(db, organizationId),
	]);

	if (!organization) return null;

	const exempt = usageExempt(organization.usage_exempt);
	const resolved = resolveBillingPlan({
		usageExempt: exempt,
		plan: subscription?.plan ?? null,
		subscriptionStatus: subscription?.status ?? null,
	});

	return {
		usageExempt: exempt,
		entitled: resolved.entitled,
		plan: resolved.plan.name,
		stripeSubscriptionId: subscription?.stripeSubscriptionId ?? null,
		stripeScheduleId: subscription?.stripeScheduleId ?? null,
	};
};
