import { logger } from '~core/logger';
import env from '~env';
import { Boxd, Stripe } from '~integrations/server';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const runDailyBillingSweep = async (): Promise<void> => {
	if (!env.features.sandboxInvestigations && !env.features.stripe) return;

	const contextId = logger.createContext();

	try {
		await runJobWithRasputinScope(
			'daily-billing-sweep',
			async () => {
				if (env.features.sandboxInvestigations) {
					await Boxd.settleRecentSandboxUsage(contextId);
				}

				if (env.features.stripe) {
					await Stripe.invoiceStorageOverage(contextId);
				}
			},
			'scheduled',
		);
	} catch (error) {
		logger.error('Daily billing sweep failed', contextId, {
			error: toLogError(error),
		});
	}
};
