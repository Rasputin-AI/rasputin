import { logger } from '~core/logger';
import { OrganizationUsage } from '~db/services';
import env from '~env';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const runHourlyBillingSweep = async (): Promise<void> => {
	if (!env.features.stripe) return;

	const contextId = logger.createContext();
	logger.debug('Starting hourly billing sweep', contextId);

	try {
		await runJobWithRasputinScope(
			'hourly-billing-sweep',
			() => OrganizationUsage.sampleMetricsStorage(contextId),
			'scheduled',
		);
	} catch (error) {
		logger.error('Hourly billing sweep failed', contextId, { error: toLogError(error) });
	}

	logger.debug('Hourly billing sweep completed', contextId);
};
