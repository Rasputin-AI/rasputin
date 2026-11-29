import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const markCompleteSession = async (
	executor: Kysely<DB>,
	sessionId: string,
): Promise<boolean> => {
	const result = await executor
		.updateTable(TABLES.ExecutionRecordingSession)
		.set({ status: 'complete' })
		.where('id', '=', sessionId)
		.where('status', '=', 'active')
		.executeTakeFirst();

	return Number(result.numUpdatedRows) > 0;
};
