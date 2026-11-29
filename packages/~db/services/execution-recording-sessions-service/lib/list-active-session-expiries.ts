import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const listActiveSessionExpiries = async (executor: Kysely<DB>) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.select(['id', 'expires_at'])
		.where('status', '=', 'active')
		.execute();
