import type { ExecutionTypeListItem } from '~core/data-types';
import { parseRuntimeExecutionKind } from '~core/lib';
import { db } from '~db';
import { ExecutionRecordingSessions, ExecutionRecordings } from '~db/services';
import type { ExecutionTypeListRow } from '~db/services/execution-metrics-service/lib/query-execution-type-list';
import { parseSessionStatus } from './parse-session-status';

export const annotateExecutionTypes = async (
	rows: ExecutionTypeListRow[],
	input: { projectId: string; organizationId: string },
): Promise<ExecutionTypeListItem[]> => {
	if (rows.length === 0) return [];
	const keys = [...new Set(rows.map((row) => row.execution_key))];
	const environments = [...new Set(rows.map((row) => row.environment))];

	const sessions = await ExecutionRecordingSessions.listLatestForTypes(db, {
		projectId: input.projectId,
		organizationId: input.organizationId,
		environments,
		executionKeys: keys,
	});

	const receivedRows = await ExecutionRecordings.countBySession(
		db,
		sessions.map((session) => session.id),
	);

	const receivedBySession = new Map(receivedRows.map((row) => [row.session_id, row.received]));

	const latestSession = new Map<string, (typeof sessions)[number]>();
	for (const session of sessions) {
		latestSession.set(`${session.environment}\0${session.execution_key}`, session);
	}

	return rows.map((row) => {
		const session = latestSession.get(`${row.environment}\0${row.execution_key}`);
		return {
			id: row.id,
			execution_key: row.execution_key,
			environment: row.environment,
			kind: parseRuntimeExecutionKind(row.kind),
			http_method: row.http_method,
			route: row.route,
			name: row.name,
			last_seen_at: row.last_seen_at,
			started_executions: row.started_executions,
			average_duration_ms: row.average_duration_ms,
			failure_rate: row.failure_rate,
			duration_sample_count: row.duration_sample_count,
			session: session
				? {
						id: session.id,
						status: parseSessionStatus(session.status),
						requested_count: session.requested_count,
						received_count: receivedBySession.get(session.id) ?? 0,
						expires_at: session.expires_at,
					}
				: null,
		};
	});
};
