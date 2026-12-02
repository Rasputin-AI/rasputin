import type { RuntimeExecutionKind, RuntimeExecutionState } from '~db/schemas';
import type { Environment } from '~db/schemas/schema-primitives';

export type ExecutionRecordingSessionStatus = 'active' | 'cancelled' | 'expired' | 'complete';

export type ExecutionTypeListItem = {
	id: string;
	execution_key: string;
	environment: Environment;
	kind: RuntimeExecutionKind;
	http_method: string | null;
	route: string | null;
	name: string | null;
	last_seen_at: Date | null;
	started_executions: string | null;
	average_duration_ms: number | null;
	failure_rate: number | null;
	duration_sample_count: string | null;
	session: {
		id: string;
		status: ExecutionRecordingSessionStatus;
		requested_count: number;
		received_count: number;
		expires_at: Date;
	} | null;
};

export type ExecutionTypeListPayload = {
	items: ExecutionTypeListItem[];
	next_cursor: string | null;
};

export type ExecutionRecordingListItem = {
	id: string;
	outcome: 'success' | 'error';
	kind: RuntimeExecutionKind;
	request_method: string | null;
	request_status: number | null;
	duration_ms: number | null;
	release: string;
	created_at: Date;
};

export type ExecutionRecordingListPayload = {
	items: ExecutionRecordingListItem[];
	next_cursor: string | null;
};

export type ExecutionTypeDetail = {
	id: string;
	execution_key: string;
	environment: Environment;
	kind: RuntimeExecutionKind;
	http_method: string | null;
	route: string | null;
	name: string | null;
	first_seen_at: Date | null;
	last_seen_at: Date | null;
	session: {
		id: string;
		status: ExecutionRecordingSessionStatus;
		requested_count: number;
		received_count: number;
		expires_at: Date;
		created_at: Date;
		seen_by_sdk: boolean;
	} | null;
};

export type ExecutionRecordingReplay = {
	runtime_state: RuntimeExecutionState | null;
	reason: string | null;
};

export type ExecutionRecordingSessionPayload = {
	id: string;
	status: ExecutionRecordingSessionStatus;
	requested_count: number;
	expires_at: Date;
};

export type CreateExecutionRecordingSessionPayload = ExecutionRecordingSessionPayload & {
	execution_type_id: string;
};

export type ExecutionRecordingLiveEvent = {
	execution_key: string;
	environment: Environment;
	kind: 'session_seen' | 'recording_captured';
};
