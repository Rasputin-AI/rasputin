import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const listActiveSessions = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		environment: Environment;
		now: Date;
	},
) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.select([
			'id',
			'execution_key',
			'expires_at',
			'requested_count',
			'settings_overrides',
			'status',
		])
		.where('project_id', '=', input.projectId)
		.where('environment', '=', input.environment)
		.where('status', '=', 'active')
		.where('expires_at', '>', input.now)
		.execute();
