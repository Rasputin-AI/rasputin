import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { InvestigationConfidence, RemediationType } from '../../../schemas';

export type CompletedInvestigationForErrorGroup = {
	id: string;
	confidence: InvestigationConfidence | null;
	remediation_type: RemediationType | null;
	fix_pr_number: number | null;
};

export const findCompletedInvestigationForErrorGroup = async (
	errorGroupId: string,
): Promise<CompletedInvestigationForErrorGroup | null> => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.select(['id', 'confidence', 'remediation_type', 'fix_pr_number'])
		.where('error_group_id', '=', errorGroupId)
		.where('status', '=', 'completed')
		.orderBy('completed_at', 'desc')
		.executeTakeFirst();

	return row ?? null;
};
