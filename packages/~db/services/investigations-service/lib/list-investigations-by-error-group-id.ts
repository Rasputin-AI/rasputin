import { TABLES } from '~core/constants';
import type { ErrorGroupHistoryEpisodeInput } from '~core/data-types';
import { db } from '../../..';

export const listInvestigationsByErrorGroupId = async (
	errorGroupId: string,
): Promise<ErrorGroupHistoryEpisodeInput[]> => {
	return db
		.selectFrom(TABLES.Investigation)
		.select([
			'id',
			'previous_investigation_id',
			'created_at',
			'trigger_reason',
			'status',
			'confidence',
			'summary',
			'remediation_type',
			'fix_pr_number',
			'started_at',
			'completed_at',
		])
		.where('error_group_id', '=', errorGroupId)
		.orderBy('created_at', 'desc')
		.execute();
};
