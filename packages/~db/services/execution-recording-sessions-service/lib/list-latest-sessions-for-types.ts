import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const listLatestSessionsForTypes = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		organizationId: string;
		environments: Environment[];
		executionKeys: string[];
	},
) =>
	executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.distinctOn(['environment', 'execution_key'])
		.select(['id', 'execution_key', 'environment', 'status', 'requested_count', 'expires_at'])
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.where('environment', 'in', input.environments)
		.where('execution_key', 'in', input.executionKeys)
		.orderBy('environment')
		.orderBy('execution_key')
		.orderBy('created_at', 'desc')
		.execute();
