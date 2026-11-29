import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';
import { decideActivationWrite } from './decide-activation-write';

export const upsertActivation = async (
	executor: Kysely<DB>,
	input: {
		organizationId: string;
		projectId: string;
		environment: Environment;
		executionKey: string;
		activatedAt: Date;
		expiresAt: Date;
		durationMs: number;
	},
): Promise<{ expiresAt: Date; stored: boolean }> => {
	const now = new Date();

	const decision = decideActivationWrite({
		now,
		activatedAt: input.activatedAt,
		expiresAt: input.expiresAt,
		durationMs: input.durationMs,
	});

	if (decision.action === 'reject') {
		const existing = await executor
			.selectFrom(TABLES.ExecutionRecordingActivation)
			.select(['expires_at'])
			.where('project_id', '=', input.projectId)
			.where('environment', '=', input.environment)
			.where('execution_key', '=', input.executionKey)
			.where('expires_at', '>', now)
			.executeTakeFirst();

		return { expiresAt: existing?.expires_at ?? input.expiresAt, stored: false };
	}

	await executor
		.deleteFrom(TABLES.ExecutionRecordingActivation)
		.where('project_id', '=', input.projectId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey)
		.where('expires_at', '<=', now)
		.execute();

	const inserted = await executor
		.insertInto(TABLES.ExecutionRecordingActivation)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			environment: input.environment,
			execution_key: input.executionKey,
			activated_at: decision.activatedAt,
			expires_at: decision.expiresAt,
			duration_ms: decision.durationMs,
		})
		.onConflict((oc) => oc.columns(['project_id', 'environment', 'execution_key']).doNothing())
		.returning(['expires_at'])
		.executeTakeFirst();

	if (inserted) return { expiresAt: inserted.expires_at, stored: true };

	const existing = await executor
		.selectFrom(TABLES.ExecutionRecordingActivation)
		.select(['expires_at'])
		.where('project_id', '=', input.projectId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey)
		.executeTakeFirst();

	return { expiresAt: existing?.expires_at ?? decision.expiresAt, stored: false };
};
