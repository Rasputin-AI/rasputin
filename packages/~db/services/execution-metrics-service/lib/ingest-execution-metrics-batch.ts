import {
	executionMetricsBatchDigest,
	validateExecutionMetricsBatch,
} from '~core/lib/execution-metrics/execution-metrics-batch';
import { coalesceExecutionMetrics } from '~core/lib/execution-metrics/execution-metrics-coalesce';
import type {
	ExecutionMetricsBatch,
	ExecutionMetricsMinute,
} from '~core/lib/execution-metrics/execution-metrics-wire';
import { parseFunctionMetricsBucketStart } from '~core/lib/function-metrics/function-metrics-bucket';
import type { FunctionMetricsIssue } from '~core/lib/function-metrics/function-metrics-issues';
import { db } from '../../..';
import { insertMetricBatch } from '../../function-metrics-service/lib/insert-metric-batch';
import { upsertMetricsExecutionTypes } from '../../function-metrics-service/lib/upsert-metrics-execution-types';
import { adjustMetricsStorageBytes } from '../../organization-usage-service/lib/adjust-metrics-storage-bytes';
import {
	type ExecutionMetricMinuteMerge,
	mergeExecutionMetricMinutes,
} from './merge-execution-metric-minutes';

type ExecutionMetricsIngestResult =
	| { ok: true; duplicate: boolean }
	| { ok: false; status: 'invalid'; issues: FunctionMetricsIssue[] }
	| {
			ok: false;
			status: 'conflict';
			code: 'batch_conflict';
	  };

const toMinuteMerges = (
	projectId: string,
	batch: ExecutionMetricsBatch,
	executionTypeIds: readonly string[],
	minutes: readonly ExecutionMetricsMinute[],
): ExecutionMetricMinuteMerge[] => {
	const merges: ExecutionMetricMinuteMerge[] = [];

	for (const minute of minutes) {
		const bucket = parseFunctionMetricsBucketStart(minute.bucket_start);
		const executionTypeId = executionTypeIds[minute.execution_type_index];
		if (bucket === undefined || !executionTypeId) {
			throw new Error('invalid_dictionary_index');
		}

		merges.push({
			projectId,
			environment: batch.environment,
			release: batch.release,
			executionTypeId,
			measurementFormat: batch.measurement_format,
			bucketStart: new Date(bucket),
			startedExecutions: BigInt(minute.started_executions),
			completedExecutions: BigInt(minute.completed_executions),
			failedExecutions: BigInt(minute.failed_executions),
			durationSampleCount: BigInt(minute.duration_sample_count),
			durationSampleSumUs: minute.duration_sample_sum_us,
			durationSampleMinUs: minute.duration_sample_min_us,
			durationSampleMaxUs: minute.duration_sample_max_us,
			durationHistogram: minute.duration_histogram,
			invalidTimingCount: BigInt(minute.invalid_timing_count),
		});
	}

	return merges;
};

const conflictResult = (code: string): ExecutionMetricsIngestResult | undefined => {
	if (code === 'batch_conflict') return { ok: false, status: 'conflict', code: 'batch_conflict' };

	if (code === 'integer_overflow') {
		return {
			ok: false,
			status: 'invalid',
			issues: [{ code: 'integer_overflow', path: '$.minutes' }],
		};
	}

	if (code === 'invalid_dictionary_index') {
		return {
			ok: false,
			status: 'invalid',
			issues: [{ code: 'invalid_dictionary_index', path: '$.minutes' }],
		};
	}

	if (code === 'invalid_execution_key') {
		return {
			ok: false,
			status: 'invalid',
			issues: [{ code: 'invalid_execution_key', path: '$.execution_types' }],
		};
	}

	return undefined;
};

export const ingestExecutionMetricsBatch = async (input: {
	projectId: string;
	organizationId: string;
	decodedBytes: Uint8Array;
	observedAt: Date;
}): Promise<ExecutionMetricsIngestResult> => {
	let value: unknown;
	try {
		value = JSON.parse(new TextDecoder().decode(input.decodedBytes));
	} catch {
		return { ok: false, status: 'invalid', issues: [{ code: 'invalid_type', path: '$' }] };
	}

	const validated = validateExecutionMetricsBatch(value, {
		observedAt: input.observedAt,
		decodedByteLength: input.decodedBytes.byteLength,
	});

	if (!validated.ok) return { ok: false, status: 'invalid', issues: validated.issues };

	const digest = executionMetricsBatchDigest(input.decodedBytes);
	const { batch } = validated;
	const coalesced = coalesceExecutionMetrics(batch.minutes);

	if (!coalesced.ok) {
		return {
			ok: false,
			status: 'invalid',
			issues: [{ code: 'integer_overflow', path: '$.minutes' }],
		};
	}

	try {
		return await db.transaction().execute(async (trx) => {
			const claim = await insertMetricBatch(trx, {
				projectId: input.projectId,
				producerId: batch.producer_id,
				batchId: batch.batch_id,
				environment: batch.environment,
				digest,
				coverage: batch.coverage,
				receivedAt: input.observedAt,
			});

			if (claim === 'duplicate') return { ok: true, duplicate: true };
			if (claim === 'conflict') throw new Error('batch_conflict');

			const executionTypeIds = await upsertMetricsExecutionTypes(trx, {
				organizationId: input.organizationId,
				projectId: input.projectId,
				environment: batch.environment,
				keys: batch.execution_types.map((entry) => entry.execution_key),
				observedAt: input.observedAt,
			});

			const storedBytesDelta = await mergeExecutionMetricMinutes(
				trx,
				toMinuteMerges(input.projectId, batch, executionTypeIds, coalesced.minutes),
			);

			await adjustMetricsStorageBytes(trx, input.organizationId, storedBytesDelta);

			return { ok: true, duplicate: false };
		});
	} catch (error) {
		const mapped = conflictResult(error instanceof Error ? error.message : '');
		if (mapped) return mapped;
		throw error;
	}
};
