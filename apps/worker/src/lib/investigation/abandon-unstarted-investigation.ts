import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';

// Failed (not pending) so enqueue-unprocessed-work will not retry an unfunded launch.
// investigations_one_active_per_group then allows a later funded spawn for the same group.

export const abandonUnstartedInvestigation = async (
	investigationId: string,
	claimGeneration: number,
	contextId: string,
): Promise<void> => {
	const updated = await db
		.updateTable(TABLES.Investigation)
		.set({
			status: 'failed',
			completed_at: new Date(),
		})
		.where('id', '=', investigationId)
		.where('status', '=', 'running')
		.where('claim_generation', '=', claimGeneration)
		.executeTakeFirst();

	if (!Number(updated.numUpdatedRows)) return;

	logger.info('Abandoned unstarted investigation after usage credits ran out', contextId, {
		investigationId,
	});
};
