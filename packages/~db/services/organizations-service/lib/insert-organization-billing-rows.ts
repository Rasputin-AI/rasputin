import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { grantIncludedPeriod } from '../../organization-usage-service/lib/grant-included-period';

export const insertOrganizationBillingRows = async (
	organizationId: string,
	trx: Transaction<DB>,
): Promise<void> => {
	await trx
		.insertInto(TABLES.OrganizationCreditAccount)
		.values({ organization_id: organizationId })
		.execute();

	await trx
		.insertInto(TABLES.OrganizationMetricsStorage)
		.values({ organization_id: organizationId })
		.execute();

	await trx
		.insertInto(TABLES.OrganizationBillingSettings)
		.values({ organization_id: organizationId })
		.execute();

	await grantIncludedPeriod(trx, organizationId);
};
