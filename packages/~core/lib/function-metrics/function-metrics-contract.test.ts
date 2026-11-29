import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRecord } from '~utils/is-record';
import {
	FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT,
	FUNCTION_METRICS_MAX_DECODED_BYTES,
} from '../../constants';
import {
	buildExecutionKey,
	isRecordableExecutionKind,
	parseExecutionKey,
} from '../execution-recording-key';
import {
	canonicalizeFunctionIdentityPath,
	functionIdentityCanonicalJson,
	functionIdentityKey,
	validateFunctionIdentityDescriptor,
} from './function-identity';
import {
	encodeFunctionMetricsBatch,
	functionMetricsBatchDigest,
	validateFunctionMetricsBatch,
} from './function-metrics-batch';
import {
	isFunctionMetricsBucketInWindow,
	parseFunctionMetricsBucketStart,
} from './function-metrics-bucket';
import { canonicalJson } from './function-metrics-canonical-json';
import { coalesceFunctionMetricMinutes } from './function-metrics-coalesce';
import { isCanonicalFunctionMetricsExecutionKey } from './function-metrics-execution-key';
import {
	durationHistogramBucket,
	functionMetricsHistogramUpperBoundUs,
} from './function-metrics-histogram';
import type { FunctionMetricsMinute } from './function-metrics-wire';

const fixtureDirectory = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

const readBytes = (name: string): Uint8Array =>
	new Uint8Array(readFileSync(join(fixtureDirectory, name)));

const readString = (value: unknown, label: string): string => {
	if (typeof value !== 'string') throw new Error(label);
	return value;
};

const readStringList = (value: unknown, label: string): string[] => {
	if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
		throw new Error(label);
	}
	return value.flatMap((item) => (typeof item === 'string' ? [item] : []));
};

const isNumberPair = (value: unknown): value is [number, number] =>
	Array.isArray(value) &&
	value.length === 2 &&
	typeof value[0] === 'number' &&
	typeof value[1] === 'number';

const isMinute = (value: unknown): value is FunctionMetricsMinute => {
	if (!isRecord(value) || !Array.isArray(value.duration_histogram)) return false;
	return (
		typeof value.function_index === 'number' &&
		typeof value.execution_type_index === 'number' &&
		typeof value.bucket_start === 'string' &&
		typeof value.started_calls === 'number' &&
		typeof value.completed_calls === 'number' &&
		typeof value.failed_calls === 'number' &&
		typeof value.duration_sample_count === 'number' &&
		typeof value.duration_sample_sum_us === 'number' &&
		(value.duration_sample_min_us === null || typeof value.duration_sample_min_us === 'number') &&
		(value.duration_sample_max_us === null || typeof value.duration_sample_max_us === 'number') &&
		typeof value.invalid_timing_count === 'number' &&
		value.duration_histogram.every(isNumberPair)
	);
};

const readMinutes = (value: unknown, label: string): FunctionMetricsMinute[] => {
	if (!Array.isArray(value)) throw new Error(label);
	return value.map((row, index) => {
		if (!isMinute(row)) throw new Error(`${label}[${index}]`);
		return {
			...row,
			duration_histogram: row.duration_histogram.map((cell) => [cell[0], cell[1]]),
		};
	});
};

type IdentityCase = {
	descriptor: unknown;
	result: 'accept' | 'reject';
	key?: string;
	canonical_json?: string;
	issues?: string[];
};

type BatchCase = {
	name: string;
	result: 'accept' | 'reject';
	observed_at: string;
	digest_sha256: string;
	issues?: string[];
};

const loadManifest = () => {
	const parsed: unknown = JSON.parse(new TextDecoder().decode(readBytes('manifest.json')));
	if (!isRecord(parsed)) throw new Error('manifest');
	const identities = parsed.identities;
	const batches = parsed.batches;
	const paths = parsed.paths;
	const executionKeys = parsed.execution_keys;
	const histogram = parsed.histogram;
	const coalesce = parsed.coalesce;
	const overflow = parsed.coalesce_overflow;
	if (
		!Array.isArray(identities) ||
		!Array.isArray(batches) ||
		!Array.isArray(paths) ||
		!Array.isArray(executionKeys) ||
		!Array.isArray(histogram) ||
		!isRecord(coalesce) ||
		!isRecord(overflow)
	) {
		throw new Error('manifest shape');
	}
	return {
		source: readString(parsed.source, 'source'),
		copy: readString(parsed.copy, 'copy'),
		observed_at: readString(parsed.observed_at, 'observed_at'),
		paths: paths.map((entry) => {
			if (!isRecord(entry)) throw new Error('path');
			const output = entry.output;
			return {
				input: readString(entry.input, 'path input'),
				output: output === null ? null : readString(output, 'path output'),
			};
		}),
		execution_keys: executionKeys.map((entry) => {
			if (!isRecord(entry) || typeof entry.ok !== 'boolean') throw new Error('execution key');
			return { key: readString(entry.key, 'execution key'), ok: entry.ok };
		}),
		identities: identities.map((entry): IdentityCase => {
			if (!isRecord(entry)) throw new Error('identity');
			const result = entry.result;
			if (result !== 'accept' && result !== 'reject') throw new Error('identity result');
			return {
				descriptor: entry.descriptor,
				result,
				...(typeof entry.key === 'string' ? { key: entry.key } : {}),
				...(typeof entry.canonical_json === 'string'
					? { canonical_json: entry.canonical_json }
					: {}),
				...(Array.isArray(entry.issues)
					? { issues: readStringList(entry.issues, 'identity issues') }
					: {}),
			};
		}),
		histogram: histogram.map((entry) => {
			if (!isRecord(entry) || typeof entry.duration_us !== 'number') throw new Error('histogram');
			const bucket = entry.bucket;
			return {
				duration_us: entry.duration_us,
				bucket: bucket === null ? null : typeof bucket === 'number' ? bucket : Number.NaN,
			};
		}),
		coalesce: {
			rows: readMinutes(coalesce.rows, 'coalesce rows'),
			merged: readMinutes(coalesce.merged, 'coalesce merged'),
		},
		coalesce_overflow: { rows: readMinutes(overflow.rows, 'coalesce overflow') },
		batches: batches.map((entry): BatchCase => {
			if (!isRecord(entry)) throw new Error('batch');
			const result = entry.result;
			if (result !== 'accept' && result !== 'reject') throw new Error('batch result');
			return {
				name: readString(entry.name, 'batch name'),
				result,
				observed_at: readString(entry.observed_at, 'observed_at'),
				digest_sha256: readString(entry.digest_sha256, 'digest'),
				...(Array.isArray(entry.issues)
					? { issues: readStringList(entry.issues, 'batch issues') }
					: {}),
			};
		}),
	};
};

const codes = (issues: Array<{ code: string }>): string[] =>
	[...new Set(issues.map((issue) => issue.code))].sort();

const nextPositiveFloat = (value: number): number => {
	const view = new DataView(new ArrayBuffer(8));
	view.setFloat64(0, value);
	view.setBigUint64(0, view.getBigUint64(0) + 1n);
	return view.getFloat64(0);
};

const matchesExecutionTypeKey = (key: string): boolean => {
	const parsed = parseExecutionKey(key);
	if (!parsed || !isRecordableExecutionKind(parsed.kind)) return false;
	return (
		buildExecutionKey({
			kind: parsed.kind,
			httpMethod: parsed.http_method ?? undefined,
			route: parsed.route ?? undefined,
			name: parsed.name ?? undefined,
		}) === key
	);
};

describe('function metrics contract fixtures', () => {
	const golden = loadManifest();

	test('fixtures are the SDK copy', () => {
		expect(golden.source).toBe('rasputin-javascript-sdk/packages/core/fixtures/function-metrics');
		expect(golden.copy).toBe('rasputin/packages/~core/lib/function-metrics/fixtures');
		expect(golden.observed_at).toBe('2026-11-01T12:40:00.000Z');
	});

	test('paths, execution keys, identities, and histogram buckets', () => {
		for (const pathCase of golden.paths) {
			expect(canonicalizeFunctionIdentityPath(pathCase.input) ?? null).toBe(pathCase.output);
		}
		const keys = new Set<string>();
		for (const keyCase of golden.execution_keys) {
			expect(isCanonicalFunctionMetricsExecutionKey(keyCase.key)).toBe(keyCase.ok);
			expect(matchesExecutionTypeKey(keyCase.key)).toBe(keyCase.ok);
		}
		for (const identity of golden.identities) {
			const result = validateFunctionIdentityDescriptor(identity.descriptor);
			if (identity.result === 'accept') {
				expect(result.ok).toBe(true);
				if (!result.ok) continue;
				if (identity.key === undefined || identity.canonical_json === undefined) {
					throw new Error('accepted identity is missing its key');
				}
				expect(functionIdentityKey(result.descriptor)).toBe(identity.key);
				expect(functionIdentityCanonicalJson(result.descriptor)).toBe(identity.canonical_json);
				expect(keys.has(identity.key)).toBe(false);
				keys.add(identity.key);
			} else {
				expect(result.ok).toBe(false);
				if (result.ok) continue;
				if (identity.issues === undefined)
					throw new Error('rejected identity is missing issue codes');
				expect(codes(result.issues)).toEqual(identity.issues);
			}
		}
		expect(functionMetricsHistogramUpperBoundUs(0)).toBe(1);
		expect(FUNCTION_METRICS_HISTOGRAM_BUCKET_COUNT).toBe(295);
		for (const sample of golden.histogram) {
			expect(durationHistogramBucket(sample.duration_us) ?? null).toBe(sample.bucket);
		}
	});

	test('batches accept, reject, and digest the checked-in bytes', () => {
		for (const entry of golden.batches) {
			const bytes = readBytes(`${entry.name}.json`);
			const text = new TextDecoder().decode(bytes);
			expect(functionMetricsBatchDigest(bytes)).toBe(entry.digest_sha256);
			const payload: unknown = JSON.parse(text);
			expect(canonicalJson(payload)).toBe(text);
			const result = validateFunctionMetricsBatch(payload, {
				observedAt: new Date(entry.observed_at),
				decodedByteLength: bytes.byteLength,
			});
			if (entry.result === 'accept') {
				expect(result.ok).toBe(true);
				if (!result.ok) continue;
				const encoded = encodeFunctionMetricsBatch(result.batch);
				const roundTrip = validateFunctionMetricsBatch(
					JSON.parse(new TextDecoder().decode(encoded)),
					{
						observedAt: new Date(entry.observed_at),
						decodedByteLength: encoded.byteLength,
					},
				);
				expect(roundTrip.ok).toBe(true);
			} else {
				expect(result.ok).toBe(false);
				if (result.ok) continue;
				if (entry.issues === undefined) throw new Error(`${entry.name} is missing issue codes`);
				expect(codes(result.issues)).toEqual(entry.issues);
			}
		}
	});

	test('coalesce sums counters, widens min and max, and refuses unsafe integers', () => {
		expect(coalesceFunctionMetricMinutes(golden.coalesce.rows)).toEqual({
			ok: true,
			rows: golden.coalesce.merged,
		});
		expect(coalesceFunctionMetricMinutes(golden.coalesce_overflow.rows)).toEqual({
			ok: false,
			code: 'integer_overflow',
		});
	});

	test('histogram edges are inclusive and non-finite durations are not buckets', () => {
		expect(durationHistogramBucket(0)).toBe(0);
		expect(durationHistogramBucket(-0)).toBe(0);
		expect(durationHistogramBucket(Number.MIN_VALUE)).toBe(1);
		const upper = functionMetricsHistogramUpperBoundUs(1);
		expect(upper).toBeDefined();
		if (upper === undefined) return;
		expect(durationHistogramBucket(upper)).toBe(2);
		expect(durationHistogramBucket(nextPositiveFloat(upper))).toBe(3);
		const last = functionMetricsHistogramUpperBoundUs(292);
		expect(last).toBeDefined();
		if (last === undefined) return;
		expect(durationHistogramBucket(last)).toBe(293);
		expect(durationHistogramBucket(nextPositiveFloat(last))).toBe(294);
		expect(durationHistogramBucket(Number.NaN)).toBeUndefined();
		expect(durationHistogramBucket(Number.POSITIVE_INFINITY)).toBeUndefined();
	});

	test('bucket window includes the oldest open minute and one minute of future skew', () => {
		const observed = Date.parse('2026-11-01T12:40:00.000Z');
		const at = (value: string) => {
			const start = parseFunctionMetricsBucketStart(value);
			expect(start).toBeDefined();
			return isFunctionMetricsBucketInWindow(start ?? 0, observed);
		};
		expect(at('2026-11-01T12:29:00.000Z')).toBe(true);
		expect(at('2026-11-01T12:28:00.000Z')).toBe(false);
		expect(at('2026-11-01T12:41:00.000Z')).toBe(true);
		expect(at('2026-11-01T12:42:00.000Z')).toBe(false);
	});

	test('a decoded chunk over the byte cap is rejected whole', () => {
		const bytes = readBytes('valid-timing-full.json');
		const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
		const result = validateFunctionMetricsBatch(payload, {
			observedAt: new Date('2026-11-01T12:40:00.000Z'),
			decodedByteLength: FUNCTION_METRICS_MAX_DECODED_BYTES + 1,
		});
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(codes(result.issues)).toEqual(['decoded_payload_too_large']);
	});
});
