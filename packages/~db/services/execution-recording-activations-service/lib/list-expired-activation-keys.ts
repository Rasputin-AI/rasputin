import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const listExpiredActivationKeys = async (
	executor: Kysely<DB>,
	input: { now: Date; limit: number },
) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingActivation)
		.select(['project_id', 'environment', 'execution_key'])
		.where('expires_at', '<=', input.now)
		.orderBy('expires_at', 'asc')
		.limit(input.limit)
		.execute();
