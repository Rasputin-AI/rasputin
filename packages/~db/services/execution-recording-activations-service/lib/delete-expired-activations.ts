import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const deleteExpiredActivation = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		environment: Environment;
		executionKey: string;
		now: Date;
	},
): Promise<number> => {
	const result = await executor
		.deleteFrom(TABLES.ExecutionRecordingActivation)
		.where('project_id', '=', input.projectId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey)
		.where('expires_at', '<=', input.now)
		.executeTakeFirst();

	return Number(result.numDeletedRows ?? 0);
};
