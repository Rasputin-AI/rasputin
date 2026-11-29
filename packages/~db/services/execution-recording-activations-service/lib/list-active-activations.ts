import type { Kysely } from 'kysely';
import { ACTIVATION_SNAPSHOT_LIMIT, TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const listActiveActivations = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		environment: Environment;
		now: Date;
	},
) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingActivation)
		.select(['execution_key', 'expires_at'])
		.where('project_id', '=', input.projectId)
		.where('environment', '=', input.environment)
		.where('expires_at', '>', input.now)
		.orderBy('activated_at', 'desc')
		.limit(ACTIVATION_SNAPSHOT_LIMIT)
		.execute();
