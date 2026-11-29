import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { InvestigationResult } from '../../../schemas';

export const updateInvestigationFromTurn = async (
	trx: Transaction<DB>,
	investigationId: string,
	initial: boolean,
	status: 'completed' | 'failed' | 'cancelled',
	report: InvestigationResult | null,
) => {
	const failed = initial && (status !== 'completed' || !report);

	const confidence = !report || report.status === 'unresolved' ? 'low' : 'medium';

	await trx
		.updateTable(TABLES.Investigation)
		.set({
			...(initial ? { status: failed ? 'failed' : 'completed', completed_at: new Date() } : {}),
			summary: report?.diagnosis.summary ?? null,
			confidence,
			remediation_type: report
				? report.remediation.type === 'none'
					? 'transient'
					: report.remediation.type
				: null,
		})
		.where('id', '=', investigationId)
		.execute();
};
