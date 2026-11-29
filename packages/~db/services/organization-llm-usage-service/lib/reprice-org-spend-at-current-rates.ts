import { logger } from '~core/logger';
import { getOrgSpend } from './get-org-spend';
import type { SpendWindow } from './month-window';

export const repriceOrgSpendAtCurrentRates = async (
	organizationId: string,
	window: SpendWindow,
	contextId: string,
): Promise<number> => {
	logger.info('Repricing organization LLM spend at current rates', contextId, {
		organizationId,
		from: window.from.toISOString(),
		to: window.to.toISOString(),
	});

	const repricedTotal = await getOrgSpend(organizationId, window, contextId, {
		useCurrentRates: true,
	});

	logger.info('Repriced organization LLM spend at current rates', contextId, {
		organizationId,
		repricedTotal,
	});

	return repricedTotal;
};
