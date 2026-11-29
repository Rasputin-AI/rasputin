import type { Kysely } from 'kysely';
import { EXPIRED_ACTIVATION_REAP_LIMIT, TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const reapExpiredActivations = async (
	executor: Kysely<DB>,
	projectId: string,
	environment: Environment,
	now = new Date(),
): Promise<number> => {
	const deleted = await executor
		.deleteFrom(TABLES.ExecutionRecordingActivation)
		.where('project_id', '=', projectId)
		.where('environment', '=', environment)
		.where('expires_at', '<=', now)
		.where('execution_key', 'in', (eb) =>
			eb
				.selectFrom(TABLES.ExecutionRecordingActivation)
				.select('execution_key')
				.where('project_id', '=', projectId)
				.where('environment', '=', environment)
				.where('expires_at', '<=', now)
				.orderBy('expires_at')
				.limit(EXPIRED_ACTIVATION_REAP_LIMIT),
		)
		.returning('execution_key')
		.execute();

	return deleted.length;
};
