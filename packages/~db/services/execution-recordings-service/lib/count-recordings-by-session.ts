import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const countRecordingsBySession = async (
	executor: Kysely<DB>,
	sessionIds: string[],
): Promise<Array<{ session_id: string; received: number }>> => {
	if (sessionIds.length === 0) return [];

	const rows = await executor
		.selectFrom(TABLES.ExecutionRecording)
		.select(['session_id', (eb) => eb.fn.countAll<number>().as('received')])
		.where('session_id', 'in', sessionIds)
		.groupBy('session_id')
		.execute();

	return rows.map((row) => ({ session_id: row.session_id, received: Number(row.received) }));
};
