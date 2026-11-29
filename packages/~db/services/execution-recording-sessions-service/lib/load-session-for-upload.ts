import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const loadSessionForUpload = async (executor: Kysely<DB>, sessionId: string) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.selectAll()
		.where('id', '=', sessionId)
		.forUpdate()
		.executeTakeFirst();
