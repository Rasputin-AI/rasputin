import type { FunctionMetricsSourceRange } from '~db/schemas/function-metrics-declaration-schema';
import type {
	FUNCTION_LIST_ACTIVITIES,
	FUNCTION_LIST_RANGES,
	FUNCTION_LIST_SORTS,
} from '../constants/function-explorer';

export type FunctionListRange = (typeof FUNCTION_LIST_RANGES)[number];
export type FunctionListSort = (typeof FUNCTION_LIST_SORTS)[number];
export type FunctionListActivity = (typeof FUNCTION_LIST_ACTIVITIES)[number];

export type FunctionListItem = {
	logical_key: string;
	identity_kind: 'stable' | 'release_scoped';
	release: string | null;
	binding_name: string | null;
	path: string | null;
	source_range: FunctionMetricsSourceRange | null;
	average_duration_ms: number | null;
	p95_duration_ms: number | null;
	duration_sample_count: string | null;
	p95_overflow: boolean;
	started_calls: string | null;
	completed_calls: string | null;
	failed_calls: string | null;
	failure_rate: number | null;
	average_calls_per_execution: number | null;
	last_observed_at: Date | null;
};

export type FunctionListPayload = {
	items: FunctionListItem[];
	next_cursor: string | null;
	from: Date;
	to: Date;
};
