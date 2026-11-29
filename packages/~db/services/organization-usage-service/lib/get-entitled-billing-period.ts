import { TABLES } from '~core/constants';
import { resolveBillingPlan } from '~core/lib';
import { db } from '../../..';
import { loadEffectiveSubscription } from './load-effective-subscription';
import { usageExempt } from './usage-exempt';

export const getEntitledBillingPeriod = async (organizationId: string) => {
	const [organization, subscription] = await Promise.all([
		db
			.selectFrom(TABLES.Organization)
			.select('usage_exempt')
			.where('id', '=', organizationId)
			.executeTakeFirst(),
		loadEffectiveSubscription(db, organizationId),
	]);

	if (!organization) return null;

	const resolved = resolveBillingPlan({
		usageExempt: usageExempt(organization.usage_exempt),
		plan: subscription?.plan ?? null,
		subscriptionStatus: subscription?.status ?? null,
	});

	return {
		entitled: resolved.entitled,
		periodStart: subscription?.periodStart ?? null,
		periodEnd: subscription?.periodEnd ?? null,
	};
};
