import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { resolveBillingPlan } from '~core/lib';
import type { DB } from '../../..';
import { loadEffectiveSubscriptions } from './load-effective-subscription';
import type { loadOrganizationPlan } from './load-organization-plan';
import { usageExempt } from './usage-exempt';

type OrganizationPlan = NonNullable<Awaited<ReturnType<typeof loadOrganizationPlan>>>;

export const loadOrganizationPlans = async (
	trx: Transaction<DB>,
): Promise<Map<string, OrganizationPlan>> => {
	const [organizations, subscriptions] = await Promise.all([
		trx.selectFrom(TABLES.Organization).select(['id', 'usage_exempt']).execute(),
		loadEffectiveSubscriptions(trx),
	]);

	const plans = new Map<string, OrganizationPlan>();

	for (const organization of organizations) {
		const subscription = subscriptions.get(organization.id) ?? null;
		const exempt = usageExempt(organization.usage_exempt);

		plans.set(organization.id, {
			usageExempt: exempt,
			subscription,
			...resolveBillingPlan({
				usageExempt: exempt,
				plan: subscription?.plan ?? null,
				subscriptionStatus: subscription?.status ?? null,
			}),
		});
	}

	return plans;
};
