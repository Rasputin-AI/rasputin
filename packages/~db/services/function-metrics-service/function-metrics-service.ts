import { deleteExpiredMetricBatches } from './lib/delete-expired-metric-batches';
import { deleteStaleFunctionMetricDays } from './lib/delete-stale-function-metric-days';
import { deleteStaleFunctionMetrics } from './lib/delete-stale-function-metrics';
import { resolveFunctionListQuery } from './lib/function-list-query';
import { getFunctionDetail } from './lib/get-function-detail';
import { getFunctionMetricsForUser } from './lib/get-function-metrics-for-user';
import { ingestFunctionMetricsBatch } from './lib/ingest-function-metrics-batch';
import { insertFunctions } from './lib/insert-functions';
import { insertMetricBatch } from './lib/insert-metric-batch';
import { listExpiredMetricBatchKeys } from './lib/list-expired-metric-batch-keys';
import { listFunctions } from './lib/list-functions';
import { listFunctionsForUser } from './lib/list-functions-for-user';
import { listStaleFunctionMetricIds } from './lib/list-stale-function-metric-ids';
import { mergeFunctionMetricMinutes } from './lib/merge-function-metric-minutes';
import { rollupFunctionMetricDay } from './lib/rollup-function-metric-day';
import { rollupFunctionMetricDays } from './lib/rollup-function-metric-days';

export class FunctionMetrics {
	static rollupDay = rollupFunctionMetricDay;
	static rollupDays = rollupFunctionMetricDays;
	static insertFunctions = insertFunctions;
	static insertBatch = insertMetricBatch;
	static ingestBatch = ingestFunctionMetricsBatch;
	static mergeMinutes = mergeFunctionMetricMinutes;
	static listStaleMetricIds = listStaleFunctionMetricIds;
	static deleteStaleMetrics = deleteStaleFunctionMetrics;
	static deleteStaleDays = deleteStaleFunctionMetricDays;
	static listExpiredBatchKeys = listExpiredMetricBatchKeys;
	static deleteExpiredBatches = deleteExpiredMetricBatches;
	static resolveListQuery = resolveFunctionListQuery;
	static list = listFunctions;
	static getDetail = getFunctionDetail;
	static listForUser = listFunctionsForUser;
	static getForUser = getFunctionMetricsForUser;
}
