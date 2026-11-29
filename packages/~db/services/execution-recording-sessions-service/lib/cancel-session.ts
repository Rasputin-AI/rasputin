import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const cancelSession = async (
	executor: Kysely<DB>,
	input: {
		sessionId: string;
		projectId: string;
		organizationId: string;
		now: Date;
	},
) => {
	const row = await executor
		.selectFrom(TABLES.ExecutionRecordingSession)
		.selectAll()
		.where('id', '=', input.sessionId)
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.executeTakeFirst();

	if (!row) return undefined;
	if (row.status !== 'active') return row;

	await executor
		.updateTable(TABLES.ExecutionRecordingSession)
		.set({ status: 'cancelled', cancelled_at: input.now })
		.where('id', '=', row.id)
		.where('status', '=', 'active')
		.execute();

	return { ...row, status: 'cancelled' as const, cancelled_at: input.now };
};
