import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const deleteStaleRecordings = async (
	executor: Kysely<DB>,
	input: { ids: string[] },
): Promise<number> => {
	if (input.ids.length === 0) return 0;

	const result = await executor
		.deleteFrom(TABLES.ExecutionRecording)
		.where('id', 'in', input.ids)
		.executeTakeFirst();

	return Number(result.numDeletedRows ?? 0);
};
