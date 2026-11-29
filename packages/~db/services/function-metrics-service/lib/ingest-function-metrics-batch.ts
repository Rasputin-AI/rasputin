import {
	functionMetricsBatchDigest,
	validateFunctionMetricsBatch,
} from '~core/lib/function-metrics/function-metrics-batch';
import { parseFunctionMetricsBucketStart } from '~core/lib/function-metrics/function-metrics-bucket';
import { coalesceFunctionMetricMinutes } from '~core/lib/function-metrics/function-metrics-coalesce';
import type { FunctionMetricsIssue } from '~core/lib/function-metrics/function-metrics-issues';
import type {
	FunctionMetricsBatch,
	FunctionMetricsMinute,
} from '~core/lib/function-metrics/function-metrics-wire';
import type { FunctionMetricsDeclaration } from '../../../schemas/function-metrics-declaration-schema';
import { adjustMetricsStorageBytes } from '../../organization-usage-service/lib/adjust-metrics-storage-bytes';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';
import { insertFunctions } from './insert-functions';
import { insertMetricBatch } from './insert-metric-batch';
import {
	type FunctionMetricMinuteMerge,
	mergeFunctionMetricMinutes,
} from './merge-function-metric-minutes';
import { upsertMetricsExecutionTypes } from './upsert-metrics-execution-types';

type FunctionMetricsIngestResult =
	| { ok: true; duplicate: boolean }
	| { ok: false; status: 'invalid'; issues: FunctionMetricsIssue[] }
	| {
			ok: false;
			status: 'conflict';
			code: 'batch_conflict' | 'function_descriptor_conflict' | 'function_version_conflict';
	  };

const resolveDeclarations = async (
	trx: FunctionMetricsExecutor,
	projectId: string,
	release: string,
	declarations: readonly FunctionMetricsDeclaration[],
): Promise<string[]> => {
	const functionIds = await insertFunctions(trx, { projectId, release, declarations });

	return declarations.map((declaration) => {
		const id = functionIds.get(declaration.logical_key);
		if (!id) throw new Error('function_descriptor_conflict');
		return id;
	});
};

const toMinuteMerges = (
	projectId: string,
	batch: FunctionMetricsBatch,
	declarationIds: readonly string[],
	executionTypeIds: readonly string[],
	minutes: readonly FunctionMetricsMinute[],
): FunctionMetricMinuteMerge[] => {
	const merges: FunctionMetricMinuteMerge[] = [];

	for (const minute of minutes) {
		const bucket = parseFunctionMetricsBucketStart(minute.bucket_start);
		const declarationId = declarationIds[minute.function_index];
		const executionTypeId = executionTypeIds[minute.execution_type_index];
		if (bucket === undefined || !declarationId || !executionTypeId) {
			throw new Error('invalid_dictionary_index');
		}

		merges.push({
			projectId,
			environment: batch.environment,
			functionId: BigInt(declarationId),
			executionTypeId,
			measurementFormat: batch.measurement_format,
			bucketStart: new Date(bucket),
			startedCalls: BigInt(minute.started_calls),
			completedCalls: BigInt(minute.completed_calls),
			failedCalls: BigInt(minute.failed_calls),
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

const conflictResult = (code: string): FunctionMetricsIngestResult | undefined => {
	if (code === 'batch_conflict') return { ok: false, status: 'conflict', code: 'batch_conflict' };

	if (code === 'function_descriptor_conflict') {
		return { ok: false, status: 'conflict', code: 'function_descriptor_conflict' };
	}

	if (code === 'function_version_conflict') {
		return { ok: false, status: 'conflict', code: 'function_version_conflict' };
	}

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

export const ingestFunctionMetricsBatch = async (
	executor: FunctionMetricsExecutor,
	input: {
		projectId: string;
		organizationId: string;
		decodedBytes: Uint8Array;
		observedAt: Date;
	},
): Promise<FunctionMetricsIngestResult> => {
	let value: unknown;
	try {
		value = JSON.parse(new TextDecoder().decode(input.decodedBytes));
	} catch {
		return { ok: false, status: 'invalid', issues: [{ code: 'invalid_type', path: '$' }] };
	}

	const validated = validateFunctionMetricsBatch(value, {
		observedAt: input.observedAt,
		decodedByteLength: input.decodedBytes.byteLength,
	});

	if (!validated.ok) return { ok: false, status: 'invalid', issues: validated.issues };

	const digest = functionMetricsBatchDigest(input.decodedBytes);
	const { batch } = validated;
	const release = batch.release;
	const coalesced = coalesceFunctionMetricMinutes(batch.minutes);

	if (!coalesced.ok) {
		return {
			ok: false,
			status: 'invalid',
			issues: [{ code: 'integer_overflow', path: '$.minutes' }],
		};
	}

	try {
		return await executor.transaction().execute(async (trx) => {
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

			const declarationIds = await resolveDeclarations(
				trx,
				input.projectId,
				release,
				batch.functions,
			);

			const executionTypeIds = await upsertMetricsExecutionTypes(trx, {
				organizationId: input.organizationId,
				projectId: input.projectId,
				environment: batch.environment,
				keys: batch.execution_types.map((entry) => entry.execution_key),
				observedAt: input.observedAt,
			});

			const storedBytesDelta = await mergeFunctionMetricMinutes(
				trx,
				toMinuteMerges(input.projectId, batch, declarationIds, executionTypeIds, coalesced.rows),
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
