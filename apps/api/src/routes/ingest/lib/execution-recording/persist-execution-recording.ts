import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import type { RuntimeExecutionState } from '~db/schemas';
import type { Environment } from '~db/schemas/schema-primitives';
import { ExecutionRecordingSessions, ExecutionRecordings, OrganizationUsage } from '~db/services';
import { applyRuntimeStatePolicyRedaction } from '../redact-ingest-secrets/apply-ingest-policy-redaction';
import { runtimeStatePersistenceMetrics } from '../runtime-state-persistence';
import { clampSettingsOverrides, mergeRedactKeys } from './clamp-settings-overrides';

type PersistRecordingResult =
	| {
			status: 'received';
			environment: Environment;
			executionKey: string;
			sessionId: string;
			inserted: boolean;
			completed: boolean;
	  }
	| {
			status: 'full';
			environment: Environment;
			executionKey: string;
			sessionId: string;
			completed: boolean;
	  }
	| { status: 'rejected' };

type PersistRecordingInput = {
	organizationId: string;
	projectId: string;
	sessionId: string;
	executionId: string;
	outcome: 'success' | 'error';
	runtimeState: RuntimeExecutionState;
	release: string;
	redactKeys?: readonly string[];
	now: Date;
};

type SessionRow = NonNullable<Awaited<ReturnType<typeof ExecutionRecordingSessions.loadForUpload>>>;

const received = (
	session: SessionRow,
	inserted: boolean,
	completed: boolean,
): PersistRecordingResult => ({
	status: 'received',
	environment: session.environment,
	executionKey: session.execution_key,
	sessionId: session.id,
	inserted,
	completed,
});

const full = (session: SessionRow, completed: boolean): PersistRecordingResult => ({
	status: 'full',
	environment: session.environment,
	executionKey: session.execution_key,
	sessionId: session.id,
	completed,
});

export const persistExecutionRecording = async (
	trx: Transaction<DB>,
	input: PersistRecordingInput,
): Promise<PersistRecordingResult> => {
	const session = await ExecutionRecordingSessions.loadForUpload(trx, input.sessionId);

	if (!session) return { status: 'rejected' };
	if (session.status === 'complete') return full(session, false);
	if (!ExecutionRecordingSessions.acceptsUpload(session, input)) return { status: 'rejected' };

	const overrides = clampSettingsOverrides(session.settings_overrides);

	applyRuntimeStatePolicyRedaction(
		input.runtimeState,
		mergeRedactKeys(input.redactKeys, overrides?.redactKeys),
	);

	const writeRecording = async (trx: Transaction<DB>): Promise<PersistRecordingResult> => {
		const current = await ExecutionRecordingSessions.loadForUpload(trx, input.sessionId);
		if (!current) return { status: 'rejected' };
		if (current.status === 'complete') return full(current, false);
		if (!ExecutionRecordingSessions.acceptsUpload(current, input)) {
			return { status: 'rejected' };
		}

		const count = (await ExecutionRecordings.countBySession(trx, [current.id]))[0]?.received ?? 0;
		if (count >= current.requested_count) {
			return full(current, await ExecutionRecordingSessions.markComplete(trx, current.id));
		}

		const counted = await OrganizationUsage.incrementRecordingPeriodUsage(
			trx,
			input.organizationId,
			input.now,
		);
		if (!counted) {
			return full(current, await ExecutionRecordingSessions.markComplete(trx, current.id));
		}

		let occurrenceId: string | null = null;
		if (input.outcome === 'error') {
			const match = await trx
				.selectFrom(TABLES.OccurrenceRuntimeState)
				.select('occurrence_id')
				.where('project_id', '=', input.projectId)
				.where('execution_id', '=', input.executionId)
				.orderBy('created_at', 'desc')
				.executeTakeFirst();
			occurrenceId = match?.occurrence_id ?? null;
		}

		const metrics = runtimeStatePersistenceMetrics(input.runtimeState);
		const request = input.runtimeState.execution.request;
		const requestStatus = request?.status;
		const durationMs = input.runtimeState.durationMs;

		const inserted = await ExecutionRecordings.insert(trx, {
			sessionId: current.id,
			projectId: input.projectId,
			organizationId: input.organizationId,
			environment: current.environment,
			executionKey: current.execution_key,
			executionId: input.executionId,
			kind: input.runtimeState.execution.kind,
			requestMethod: request?.method?.trim() || null,
			requestStatus: requestStatus == null ? null : Math.round(requestStatus),
			durationMs:
				durationMs != null && Number.isFinite(durationMs) && durationMs >= 0 ? durationMs : null,
			outcome: input.outcome,
			occurrenceId,
			release: input.release,
			captureCompleteness: metrics.capture_completeness,
			captureReason: metrics.capture_reason,
			functionValues: input.runtimeState.captureProfile.functionValues,
			runtimeState: input.runtimeState,
			stateBytes: metrics.state_bytes,
			now: input.now,
		});

		if (inserted === 'duplicate') {
			await OrganizationUsage.releaseRecordingPeriodUsage(trx, input.organizationId, input.now);
			return received(current, false, false);
		}

		const completed =
			count + 1 >= current.requested_count
				? await ExecutionRecordingSessions.markComplete(trx, current.id)
				: false;

		return received(current, true, completed);
	};

	return writeRecording(trx);
};
