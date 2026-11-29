import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { toJsonb } from '../../../helpers';
import type { Environment } from '../../../schemas';
import { OrganizationUsage } from '../../organization-usage-service';
import { expireElapsedSessions } from './expire-elapsed-sessions';

export const insertSession = async (
	trx: Transaction<DB>,
	input: {
		sessionId: string;
		projectId: string;
		organizationId: string;
		environment: Environment;
		executionKey: string;
		requestedCount: number;
		expiresAt: Date;
		overrides: unknown | null;
		createdBy: string;
		now: Date;
	},
): Promise<boolean> => {
	await expireElapsedSessions(trx, {
		now: input.now,
		projectId: input.projectId,
		environment: input.environment,
		executionKey: input.executionKey,
	});

	const quota = await OrganizationUsage.recordingQuotaRemaining(
		trx,
		input.organizationId,
		input.now,
	);
	if (quota.remaining != null && input.requestedCount > quota.remaining) return false;

	await trx
		.insertInto(TABLES.ExecutionRecordingSession)
		.values({
			id: input.sessionId,
			project_id: input.projectId,
			organization_id: input.organizationId,
			environment: input.environment,
			execution_key: input.executionKey,
			requested_count: input.requestedCount,
			expires_at: input.expiresAt,
			status: 'active',
			settings_overrides: input.overrides ? toJsonb(input.overrides) : null,
			created_by: input.createdBy,
			created_at: input.now,
		})
		.execute();

	return true;
};
