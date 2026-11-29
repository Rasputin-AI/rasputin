import { logger } from '~core/logger';
import type { SpendWindow } from './month-window';
import { selectUnpricedUsageRows, type UnpricedUsageRow } from './priced-usage-query';

type FindUnpricedUsageRowsInput = {
	organizationId?: string;
	window?: SpendWindow;
};

export const findUnpricedUsageRows = async (
	input: FindUnpricedUsageRowsInput,
	contextId: string,
): Promise<UnpricedUsageRow[]> => {
	logger.info('Finding unpriced LLM usage rows', contextId, { input });

	const rows = await selectUnpricedUsageRows(input, contextId);

	if (rows.length > 0) {
		logger.warning('Found unpriced LLM usage rows', contextId, {
			rowCount: rows.length,
			rowIds: rows.map((row) => row.id),
		});
	} else {
		logger.debug('No unpriced LLM usage rows found', contextId);
	}

	return rows;
};
