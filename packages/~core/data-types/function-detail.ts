import type { ExecutionTypeListItem } from './execution-recording';
import type { FunctionListItem } from './function-list';

export type FunctionMetricSummary = {
	started_calls: string | null;
	completed_calls: string | null;
	failed_calls: string | null;
	failure_rate: number | null;
	duration_sample_count: string | null;
	average_duration_ms: number | null;
	p50_duration_ms: number | null;
	p95_duration_ms: number | null;
	p50_overflow: boolean;
	p95_overflow: boolean;
};

export type FunctionHistoryBucket = FunctionMetricSummary & {
	from: Date;
	to: Date;
};

export type FunctionExecution = Pick<
	ExecutionTypeListItem,
	'id' | 'execution_key' | 'environment' | 'kind' | 'http_method' | 'route' | 'name'
> & {
	started_calls: string;
	failed_calls: string;
	p95_duration_ms: number | null;
	p95_overflow: boolean;
	average_calls_per_execution: number | null;
};

export type FunctionDetail = {
	function: Pick<
		FunctionListItem,
		'logical_key' | 'identity_kind' | 'binding_name' | 'path' | 'source_range'
	>;
	source_release: string;
	observed_releases: string[];
	deployments: Array<{ id: string; release: string; first_seen_at: Date }>;
	from: Date;
	to: Date;
	bucket_minutes: number;
	executions: FunctionExecution[];
	execution_type_id: string | null;
	summary: FunctionMetricSummary;
	average_calls_per_execution: number | null;
	history: FunctionHistoryBucket[];
};
