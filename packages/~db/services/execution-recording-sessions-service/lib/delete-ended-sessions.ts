import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const deleteEndedSessions = async (
	executor: Kysely<DB>,
	input: { ids: string[] },
): Promise<number> => {
	if (input.ids.length === 0) return 0;

	const result = await executor
		.deleteFrom(TABLES.ExecutionRecordingSession)
		.where('id', 'in', input.ids)
		.where('status', 'in', ['cancelled', 'expired', 'complete'])
		.executeTakeFirst();

	return Number(result.numDeletedRows ?? 0);
};
