import { environmentSchema } from '~db/schemas/schema-primitives';
import { sha256Hex } from '~utils/crypto';
import { isRecord } from '~utils/is-record';
import {
	EXECUTION_METRICS_SCHEMA_VERSION,
	FUNCTION_METRICS_MAX_DECODED_BYTES,
	FUNCTION_METRICS_MAX_MINUTE_ROWS,
	type FunctionMetricsMeasurementFormat,
	isFunctionMetricsMeasurementFormat,
	UUID_PATTERN,
} from '../../constants';
import {
	isFunctionMetricsBucketInWindow,
	parseFunctionMetricsBucketStart,
} from '../function-metrics/function-metrics-bucket';
import {
	createFunctionMetricsIssues,
	type FunctionMetricsIssue,
} from '../function-metrics/function-metrics-issues';
import { exactKeys } from '../function-metrics/function-metrics-parse';
import {
	readFunctionMetricsCoverage,
	readFunctionMetricsExecutionTypes,
	readFunctionMetricsRelease,
} from '../function-metrics/function-metrics-read-batch';
import { coalesceExecutionMetrics } from './execution-metrics-coalesce';
import { readExecutionMetricsMinute } from './execution-metrics-minute';
import {
	EXECUTION_METRICS_BATCH_FIELDS,
	type ExecutionMetricsBatch,
	type ExecutionMetricsMinute,
} from './execution-metrics-wire';

export type ValidateExecutionMetricsBatchOptions = {
	observedAt: Date;
	decodedByteLength: number;
};

export type ExecutionMetricsBatchValidation =
	| { ok: true; batch: ExecutionMetricsBatch }
	| { ok: false; issues: FunctionMetricsIssue[] };

const decodedSizeIsAllowed = (decodedByteLength: number): boolean =>
	Number.isSafeInteger(decodedByteLength) &&
	decodedByteLength >= 0 &&
	decodedByteLength <= FUNCTION_METRICS_MAX_DECODED_BYTES;

const readMinutes = (
	value: readonly unknown[],
	format: FunctionMetricsMeasurementFormat | undefined,
	issues: ReturnType<typeof createFunctionMetricsIssues>,
): ExecutionMetricsMinute[] | undefined => {
	const minutes: ExecutionMetricsMinute[] = [];
	let ok = true;

	for (let index = 0; index < value.length; index++) {
		const minute = readExecutionMetricsMinute(value[index], `$.minutes[${index}]`, format, issues);
		if (!minute) ok = false;
		else minutes.push(minute);
	}

	return ok ? minutes : undefined;
};

const checkMinuteReferences = (
	minutes: readonly ExecutionMetricsMinute[],
	executionTypeCount: number | undefined,
	covered: ReadonlySet<string> | undefined,
	observedAtMs: number,
	issues: ReturnType<typeof createFunctionMetricsIssues>,
): void => {
	for (const minute of minutes) {
		if (executionTypeCount !== undefined && minute.execution_type_index >= executionTypeCount) {
			issues.add('invalid_dictionary_index', '$.minutes');
		}
		if (covered && !covered.has(minute.bucket_start)) {
			issues.add('coverage_bucket_missing', '$.minutes');
		}

		const start = parseFunctionMetricsBucketStart(minute.bucket_start);
		if (start !== undefined && !isFunctionMetricsBucketInWindow(start, observedAtMs)) {
			issues.add('bucket_outside_window', '$.minutes');
		}
	}
};

/** SHA-256 of the exact decoded JSON bytes. Retries must resend those bytes. */
export const executionMetricsBatchDigest = (decodedPayload: Uint8Array): string =>
	sha256Hex(decodedPayload);

export const validateExecutionMetricsBatch = (
	value: unknown,
	options: ValidateExecutionMetricsBatchOptions,
): ExecutionMetricsBatchValidation => {
	const issues = createFunctionMetricsIssues();
	const observedAtMs = options.observedAt.getTime();

	if (Number.isNaN(observedAtMs)) {
		issues.add('invalid_observed_at', '$');
		return { ok: false, issues: issues.items };
	}
	if (!decodedSizeIsAllowed(options.decodedByteLength)) {
		issues.add('decoded_payload_too_large', '$');
	}
	if (!isRecord(value)) {
		issues.add('invalid_type', '$');
		return { ok: false, issues: issues.items };
	}
	if (!exactKeys(value, EXECUTION_METRICS_BATCH_FIELDS, '$', issues)) {
		return { ok: false, issues: issues.items };
	}

	if (value.schema_version !== EXECUTION_METRICS_SCHEMA_VERSION) {
		issues.add('invalid_schema_version', '$.schema_version');
	}

	const format = isFunctionMetricsMeasurementFormat(value.measurement_format)
		? value.measurement_format
		: undefined;

	if (!format) issues.add('invalid_measurement_format', '$.measurement_format');

	if (typeof value.producer_id !== 'string' || !UUID_PATTERN.test(value.producer_id)) {
		issues.add('invalid_uuid', '$.producer_id');
	}
	if (typeof value.batch_id !== 'string' || !UUID_PATTERN.test(value.batch_id)) {
		issues.add('invalid_uuid', '$.batch_id');
	}

	const environment = environmentSchema.safeParse(value.environment);
	if (!environment.success) issues.add('invalid_environment', '$.environment');

	const release = readFunctionMetricsRelease(value.release, issues);
	const executionTypes = readFunctionMetricsExecutionTypes(value.execution_types, issues);
	const coverage = readFunctionMetricsCoverage(value.coverage, issues);

	if (!Array.isArray(value.minutes)) {
		issues.add('invalid_type', '$.minutes');
		return { ok: false, issues: issues.items };
	}
	if (value.minutes.length > FUNCTION_METRICS_MAX_MINUTE_ROWS) {
		issues.add('too_many_rows', '$.minutes');
		return { ok: false, issues: issues.items };
	}

	const minutes = readMinutes(value.minutes, format, issues);

	if (coverage) {
		for (const bucket of coverage.covered_bucket_starts) {
			const start = parseFunctionMetricsBucketStart(bucket);
			if (start !== undefined && !isFunctionMetricsBucketInWindow(start, observedAtMs)) {
				issues.add('bucket_outside_window', '$.coverage.covered_bucket_starts');
			}
		}
	}

	if (minutes) {
		checkMinuteReferences(
			minutes,
			executionTypes?.length,
			coverage ? new Set(coverage.covered_bucket_starts) : undefined,
			observedAtMs,
			issues,
		);
		const coalesced = coalesceExecutionMetrics(minutes);
		if (!coalesced.ok) issues.add('integer_overflow', '$.minutes');
	}

	if (
		issues.items.length > 0 ||
		value.schema_version !== EXECUTION_METRICS_SCHEMA_VERSION ||
		!format ||
		typeof value.producer_id !== 'string' ||
		typeof value.batch_id !== 'string' ||
		!environment.success ||
		!release ||
		!executionTypes ||
		!coverage ||
		!minutes
	) {
		return { ok: false, issues: issues.items };
	}

	return {
		ok: true,
		batch: {
			schema_version: EXECUTION_METRICS_SCHEMA_VERSION,
			measurement_format: format,
			producer_id: value.producer_id,
			batch_id: value.batch_id,
			environment: environment.data,
			release,
			execution_types: executionTypes,
			minutes,
			coverage,
		},
	};
};
