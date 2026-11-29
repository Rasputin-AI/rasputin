import { TABLES } from '~core/constants';
import { db } from '../../..';

export const findOrganizationForStripeCustomer = async (stripeCustomerId: string) => {
	return db
		.selectFrom(TABLES.Organization)
		.select(['id', 'usage_exempt'])
		.where('stripeCustomerId', '=', stripeCustomerId)
		.executeTakeFirst();
};
