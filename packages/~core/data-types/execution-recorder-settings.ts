export type ExecutionRecorderSessionOverrides = {
	maxCapturedCallsPerFunction?: number;
	maxExecutionHoldMs?: number;
	maxDepth?: number;
	maxObjectKeys?: number;
	maxArrayElements?: number;
	maxStringLength?: number;
	maxSerializedValueBytes?: number;
	excludeSources?: string[];
	redactKeys?: string[];
};

export type ExecutionRecorderSettings = ExecutionRecorderSessionOverrides & {
	recorder_enabled?: boolean;
	fullCaptureDurationMs?: number;
	maxEventsPerExecution?: number;
	maxActiveMemoryBytes?: number;
	maxRetainedErrorRecordings?: number;
};
