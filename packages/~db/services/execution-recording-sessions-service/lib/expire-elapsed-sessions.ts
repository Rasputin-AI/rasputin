import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export type ExecutionRecordingScope = {
	projectId: string;
	environment: Environment;
};

type SessionScope = {
	now: Date;
	projectId?: string;
	environment?: Environment;
	executionKey?: string;
};

const uniqueScopes = (
	rows: Array<{ project_id: string; environment: Environment }>,
): ExecutionRecordingScope[] => {
	const scopes = new Map<string, ExecutionRecordingScope>();

	for (const row of rows) {
		scopes.set(`${row.project_id}\0${row.environment}`, {
			projectId: row.project_id,
			environment: row.environment,
		});
	}

	return [...scopes.values()];
};

export const expireElapsedSessions = async (
	executor: Kysely<DB>,
	input: SessionScope,
): Promise<ExecutionRecordingScope[]> => {
	let elapsed = executor
		.updateTable(TABLES.ExecutionRecordingSession)
		.set({ status: 'expired' })
		.where('status', '=', 'active')
		.where('expires_at', '<=', input.now);

	if (input.projectId) elapsed = elapsed.where('project_id', '=', input.projectId);
	if (input.environment) elapsed = elapsed.where('environment', '=', input.environment);
	if (input.executionKey) elapsed = elapsed.where('execution_key', '=', input.executionKey);

	const rows = await elapsed.returning(['project_id', 'environment']).execute();
	return uniqueScopes(rows);
};
