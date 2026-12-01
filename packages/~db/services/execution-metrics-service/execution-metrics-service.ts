import { deleteStaleExecutionMetricDays } from './lib/delete-stale-execution-metric-days';
import { deleteStaleExecutionMetrics } from './lib/delete-stale-execution-metrics';
import { getExecutionMetricsForUser } from './lib/get-execution-metrics-for-user';
import { ingestExecutionMetricsBatch } from './lib/ingest-execution-metrics-batch';
import { listStaleExecutionMetricIds } from './lib/list-stale-execution-metric-ids';
import { queryExecutionMetricsHistory } from './lib/query-execution-metrics-history';
import { queryExecutionMetricsSummary } from './lib/query-execution-metrics-summary';
import { queryExecutionTypeList } from './lib/query-execution-type-list';
import { queryFunctionCallsPerExecution } from './lib/query-function-calls-per-execution';
import { queryFunctionCallsPerExecutionByType } from './lib/query-function-calls-per-execution-by-type';
import { rollupExecutionMetricDay } from './lib/rollup-execution-metric-day';
import { rollupExecutionMetricDays } from './lib/rollup-execution-metric-days';

export class ExecutionMetrics {
	static ingestBatch = ingestExecutionMetricsBatch;
	static rollupDay = rollupExecutionMetricDay;
	static rollupDays = rollupExecutionMetricDays;
	static listStaleMetricIds = listStaleExecutionMetricIds;
	static deleteStaleMetrics = deleteStaleExecutionMetrics;
	static deleteStaleDays = deleteStaleExecutionMetricDays;
	static summary = queryExecutionMetricsSummary;
	static history = queryExecutionMetricsHistory;
	static listTypes = queryExecutionTypeList;
	static functionCallsPerExecution = queryFunctionCallsPerExecution;
	static functionCallsPerExecutionByType = queryFunctionCallsPerExecutionByType;
	static getForUser = getExecutionMetricsForUser;
}
