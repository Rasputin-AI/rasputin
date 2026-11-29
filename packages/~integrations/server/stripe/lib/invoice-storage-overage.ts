import { logger } from '~core/logger';
import { OrganizationUsage } from '~db/services';
import env from '~env';
import { billStorageOveragePeriod } from './bill-storage-overage-period';

export const invoiceStorageOverage = async (contextId: string, now = new Date()): Promise<void> => {
	if (!env.features.stripe) return;

	const periods = await OrganizationUsage.listUnbilledStorageOveragePeriods(now);

	for (const period of periods) {
		try {
			await billStorageOveragePeriod({
				organizationId: period.organizationId,
				stripeCustomerId: period.stripeCustomerId,
				periodStart: period.periodStart,
				periodEnd: period.periodEnd,
				contextId,
			});
		} catch (error) {
			logger.error('Failed to invoice metrics storage overage', contextId, {
				organizationId: period.organizationId,
				from: period.periodStart,
				to: period.periodEnd,
				error: error instanceof Error ? error.message : String(error),
			});
		}
	}
};
