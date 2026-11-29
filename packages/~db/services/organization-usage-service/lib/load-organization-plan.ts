import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { resolveBillingPlan } from '~core/lib';
import type { DB } from '../../..';
import { loadEffectiveSubscription } from './load-effective-subscription';
import { usageExempt } from './usage-exempt';

export const loadOrganizationPlan = async (trx: Transaction<DB>, organizationId: string) => {
	const organization = await trx
		.selectFrom(TABLES.Organization)
		.select(['id', 'usage_exempt'])
		.where('id', '=', organizationId)
		.executeTakeFirst();

	if (!organization) return null;

	const subscription = await loadEffectiveSubscription(trx, organizationId);
	const exempt = usageExempt(organization.usage_exempt);

	return {
		usageExempt: exempt,
		subscription,
		...resolveBillingPlan({
			usageExempt: exempt,
			plan: subscription?.plan ?? null,
			subscriptionStatus: subscription?.status ?? null,
		}),
	};
};
