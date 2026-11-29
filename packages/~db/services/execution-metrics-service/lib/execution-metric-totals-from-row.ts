import type { ExecutionMetricTotals } from './summarize-execution-metrics';

export const executionMetricTotalsFromRow = (row: {
	started_executions: string | null;
	completed_executions: string | null;
	failed_executions: string | null;
	duration_sample_count: string | null;
	duration_sample_sum_us: number | null;
	histogram: Record<string, string> | null;
}): ExecutionMetricTotals | undefined => {
	if (row.started_executions === null && row.completed_executions === null) return undefined;

	return {
		started_executions: row.started_executions ?? '0',
		completed_executions: row.completed_executions ?? '0',
		failed_executions: row.failed_executions ?? '0',
		duration_sample_count: row.duration_sample_count ?? '0',
		duration_sample_sum_us: row.duration_sample_sum_us ?? 0,
		histogram: row.histogram,
	};
};
