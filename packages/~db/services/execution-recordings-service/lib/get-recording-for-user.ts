import { ROUTES, TABLES } from '~core/constants';
import { parseRuntimeExecutionKind } from '~core/lib';
import { WEB_ORIGIN } from '~core/origin';
import { db } from '../../..';
import { runtimeExecutionStateSchema } from '../../../schemas/occurrence-runtime-state-schema';

export const getRecordingForUser = async (input: {
	userId: string;
	projectId: string;
	recordingId: string;
}) => {
	const row = await db
		.selectFrom(TABLES.ExecutionRecording)
		.select([
			'execution_recordings.id',
			'execution_recordings.execution_key',
			'execution_recordings.environment',
			'execution_recordings.kind',
			'execution_recordings.outcome',
			'execution_recordings.request_method',
			'execution_recordings.request_status',
			'execution_recordings.duration_ms',
			'execution_recordings.release',
			'execution_recordings.created_at',
			'execution_recordings.state',
		])
		.where('execution_recordings.id', '=', input.recordingId)
		.where('execution_recordings.project_id', '=', input.projectId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'execution_recordings.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();

	if (!row) return { recording: null, reason: 'not_found' as const };

	const parsed = runtimeExecutionStateSchema.safeParse(row.state);

	return {
		recording: {
			id: row.id,
			executionKey: row.execution_key,
			environment: row.environment,
			kind: parseRuntimeExecutionKind(row.kind),
			outcome: row.outcome === 'error' ? 'error' : 'success',
			requestMethod: row.request_method,
			requestStatus: row.request_status,
			durationMs: row.duration_ms,
			release: row.release,
			createdAt: row.created_at.toISOString(),
			runtimeState: parsed.success ? parsed.data : null,
			url: `${WEB_ORIGIN}${ROUTES.web.dashboard.projectExecutions(input.projectId)}`,
		},
		reason: parsed.success ? null : ('invalid_runtime_state' as const),
	};
};
