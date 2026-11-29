import { randomUUID } from 'node:crypto';
import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import { toJsonb } from '../../../helpers';
import type { Environment, RuntimeExecutionState } from '../../../schemas';

export const insertExecutionRecording = async (
	executor: Kysely<DB>,
	input: {
		sessionId: string;
		projectId: string;
		organizationId: string;
		environment: Environment;
		executionKey: string;
		executionId: string;
		kind: string;
		requestMethod: string | null;
		requestStatus: number | null;
		durationMs: number | null;
		outcome: 'success' | 'error';
		occurrenceId: string | null;
		release: string;
		captureCompleteness: string;
		captureReason: string | null;
		functionValues: string;
		runtimeState: RuntimeExecutionState;
		stateBytes: number;
		now: Date;
	},
): Promise<'inserted' | 'duplicate'> => {
	const inserted = await executor
		.insertInto(TABLES.ExecutionRecording)
		.values({
			id: randomUUID(),
			session_id: input.sessionId,
			project_id: input.projectId,
			organization_id: input.organizationId,
			environment: input.environment,
			execution_key: input.executionKey,
			execution_id: input.executionId,
			kind: input.kind,
			request_method: input.requestMethod,
			request_status: input.requestStatus,
			duration_ms: input.durationMs,
			outcome: input.outcome,
			occurrence_id: input.occurrenceId,
			release: input.release,
			capture_completeness: input.captureCompleteness,
			capture_reason: input.captureReason,
			function_values: input.functionValues,
			state: toJsonb(input.runtimeState),
			state_bytes: input.stateBytes,
			created_at: input.now,
		})
		.onConflict((conflict) => conflict.columns(['session_id', 'execution_id']).doNothing())
		.returning('id')
		.executeTakeFirst();

	return inserted ? 'inserted' : 'duplicate';
};
