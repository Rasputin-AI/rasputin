export type ExecutionMetricSummary = {
	started_executions: string | null;
	completed_executions: string | null;
	failed_executions: string | null;
	failure_rate: number | null;
	duration_sample_count: string | null;
	average_duration_ms: number | null;
	p50_duration_ms: number | null;
	p95_duration_ms: number | null;
	p99_duration_ms: number | null;
	p50_overflow: boolean;
	p95_overflow: boolean;
	p99_overflow: boolean;
};

export type ExecutionMetricHistoryBucket = ExecutionMetricSummary & {
	from: Date;
	to: Date;
};

export type ExecutionFunctionCallsPerExecution = {
	logical_key: string;
	started_calls: string;
	started_executions: string;
	average_calls_per_execution: number | null;
};

export type ExecutionTypeMetrics = {
	summary: ExecutionMetricSummary;
	history: ExecutionMetricHistoryBucket[];
	deployments: Array<{ id: string; release: string; first_seen_at: Date }>;
	from: Date;
	to: Date;
	bucket_minutes: number;
};
