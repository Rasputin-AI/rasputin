import { MS_PER_DAY } from './ms-per-day';
import { HOUR_MS } from './ms-per-hour';
import { MINUTE_MS } from './ms-per-minute';

export const MAX_EXECUTION_RECORDING_KEY_LENGTH = 256;
export const EXECUTION_TYPE_LIST_PAGE_SIZE = 20;
export const MAX_EXECUTION_RECORDING_COUNT = 60;
export const EXECUTION_RECORDING_LIST_PAGE_SIZE = 20;
export const SDK_INSTANCE_RETENTION_MS = 7 * MS_PER_DAY;
// last_seen is only for 7-day prune. Rewrite the instance row at most this often.
export const SDK_INSTANCE_TOUCH_MS = 6 * HOUR_MS;
export const DEFAULT_EXECUTION_RECORDING_COUNT = 1;
export const DEFAULT_EXECUTION_RECORDING_DURATION_MS = 15 * MINUTE_MS;
export const MIN_EXECUTION_RECORDING_DURATION_MS = MINUTE_MS;
export const MAX_EXECUTION_RECORDING_DURATION_MS = HOUR_MS;
export const EXECUTION_TYPE_RETENTION_MS = 90 * MS_PER_DAY;
export const EXECUTION_RECORDING_UPLOAD_GRACE_MS = 60_000;
export const MIN_ACTIVATION_DURATION_MS = 1_000;
export const MAX_ACTIVATION_DURATION_MS = 7 * MS_PER_DAY;
export const ACTIVATION_SNAPSHOT_LIMIT = 500;
export const EXPIRED_ACTIVATION_REAP_LIMIT = 50;
export const EXECUTION_RECORDING_CACHE_TTL_MS = MINUTE_MS;
export const EXECUTION_RECORDING_CACHE_TIMEOUT_MS = 150;
export const EXECUTION_RECORDING_CACHE_INVALIDATE_ATTEMPTS = 3;
export const DSN_AUTH_CACHE_TTL_MS = 15 * MINUTE_MS;

export const MAX_EXECUTION_RECORDINGS_PER_BATCH = 32;
export const EXECUTION_RECORDING_REAP_LIMIT = 50;
export const MAX_SESSION_EXCLUDE_SOURCES = 32;
export const MAX_SESSION_EXCLUDE_SOURCE_LENGTH = 256;

export const EXECUTION_RECORDER_SETTING_DEFAULTS = {
	maxDepth: 3,
	maxObjectKeys: 30,
	maxArrayElements: 20,
	maxStringLength: 500,
	maxSerializedValueBytes: 16 * 1024,
	maxCapturedCallsPerFunction: 1,
	maxExecutionHoldMs: 60_000,
} as const;

export const EXECUTION_RECORDING_SESSION_OVERRIDE_BOUNDS = {
	maxDepth: { min: 1, max: 8 },
	maxObjectKeys: { min: 1, max: 100 },
	maxArrayElements: { min: 1, max: 100 },
	maxStringLength: { min: 32, max: 4000 },
	maxSerializedValueBytes: { min: 1024, max: 64 * 1024 },
	maxCapturedCallsPerFunction: { min: 1, max: 100 },
	maxExecutionHoldMs: { min: 1_000, max: 5 * MINUTE_MS },
} as const;

export const executionRecordingPolicyRevisionKey = (projectId: string, environment: string) =>
	`exec-rec:policy:rev:${encodeURIComponent(projectId)}:${encodeURIComponent(environment)}`;

export const executionRecordingPolicySnapshotKey = (
	projectId: string,
	environment: string,
	revision: string,
) =>
	`exec-rec:policy:snap:${encodeURIComponent(projectId)}:${encodeURIComponent(environment)}:${revision}`;

export const executionRecordingSessionSeenKey = (sessionId: string) =>
	`exec-rec:sess-seen:${encodeURIComponent(sessionId)}`;

export const dsnAuthProjectionCacheKey = (tokenDigest: string) => `dsn-auth:${tokenDigest}`;

export const dsnAuthProjectionRevisionKey = (tokenDigest: string) => `dsn-auth:rev:${tokenDigest}`;
