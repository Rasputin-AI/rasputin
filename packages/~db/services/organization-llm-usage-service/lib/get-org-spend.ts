import { logger } from '~core/logger';
import { computeUsageRowCost } from './compute-usage-row-cost';
import type { SpendWindow } from './month-window';
import { selectPricedUsageRows } from './priced-usage-query';

type GetOrgSpendOptions = {
	useCurrentRates?: boolean;
};

export const getOrgSpend = async (
	organizationId: string,
	window: SpendWindow,
	contextId: string,
	options: GetOrgSpendOptions = {},
): Promise<number> => {
	const mode = options.useCurrentRates ? 'current' : 'historical';

	logger.info('Computing organization LLM spend', contextId, {
		organizationId,
		from: window.from.toISOString(),
		to: window.to.toISOString(),
		mode,
	});

	const rows = await selectPricedUsageRows({ organizationId, window }, mode, contextId);

	const totalCostUsd = rows.reduce(
		(sum, row) => sum + computeUsageRowCost(row, row).totalCostUsd,
		0,
	);

	logger.info('Computed organization LLM spend', contextId, {
		organizationId,
		usageRowCount: rows.length,
		totalCostUsd,
	});

	return totalCostUsd;
};
