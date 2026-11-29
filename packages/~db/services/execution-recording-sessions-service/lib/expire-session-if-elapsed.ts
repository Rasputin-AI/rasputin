import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { ExecutionRecordingScope } from './expire-elapsed-sessions';

export const expireSessionIfElapsed = async (
	executor: Kysely<DB>,
	sessionId: string,
	now = new Date(),
): Promise<ExecutionRecordingScope | undefined> => {
	const expired = await executor
		.updateTable(TABLES.ExecutionRecordingSession)
		.set({ status: 'expired' })
		.where('id', '=', sessionId)
		.where('status', '=', 'active')
		.where('expires_at', '<=', now)
		.returning(['project_id', 'environment'])
		.executeTakeFirst();

	if (!expired) return undefined;
	return { projectId: expired.project_id, environment: expired.environment };
};
