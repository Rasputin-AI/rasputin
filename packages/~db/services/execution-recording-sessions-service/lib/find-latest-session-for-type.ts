import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const findLatestSessionForType = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		organizationId: string;
		environment: Environment;
		executionKey: string;
	},
) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.selectAll()
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey)
		.orderBy('created_at', 'desc')
		.executeTakeFirst();
