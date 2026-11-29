import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';

export const markErrorGroupAsNoise = async (
	errorGroupId: string,
	organizationId: string,
	contextId: string,
	now = new Date(),
): Promise<{ status: 'marked' | 'not_found' }> => {
	const group = await db
		.updateTable(TABLES.ErrorGroup)
		.set({
			classification: 'noise',
			pending_resolution_type: null,
			pending_resolution_commit_sha: null,
			pending_resolution_requested_at: null,
			updated_at: now,
		})
		.where('id', '=', errorGroupId)
		.where('organization_id', '=', organizationId)
		.returning('id')
		.executeTakeFirst();

	if (!group) return { status: 'not_found' };

	logger.info('Marked error group as noise', contextId, { errorGroupId });
	return { status: 'marked' };
};
