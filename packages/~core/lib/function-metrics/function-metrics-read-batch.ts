import {
	type FunctionMetricsDeclaration,
	functionMetricsDeclarationSchema,
} from '~db/schemas/function-metrics-declaration-schema';
import { isRecord } from '~utils/is-record';
import {
	FUNCTION_METRICS_MAX_COVERED_BUCKETS,
	FUNCTION_METRICS_MAX_EXECUTION_TYPES,
	FUNCTION_METRICS_MAX_FUNCTIONS,
} from '../../constants';
import {
	functionIdentityCanonicalJson,
	functionIdentityKey,
	parseFunctionIdentityDescriptor,
} from './function-identity';
import { parseFunctionMetricsBucketStart } from './function-metrics-bucket';
import { isCanonicalFunctionMetricsExecutionKey } from './function-metrics-execution-key';
import type { FunctionMetricsIssueCode, FunctionMetricsIssues } from './function-metrics-issues';
import { exactKeys, readCount } from './function-metrics-parse';
import {
	FUNCTION_METRICS_COVERAGE_COUNTERS,
	FUNCTION_METRICS_COVERAGE_FIELDS,
	FUNCTION_METRICS_EXECUTION_TYPE_FIELDS,
	type FunctionMetricsCoverage,
	type FunctionMetricsExecutionType,
} from './function-metrics-wire';

const SOURCE_REVISION_PATTERN = /^[0-9a-f]{7,40}$/;

const DECLARATION_ISSUE_CODES: Record<string, FunctionMetricsIssueCode> = {
	runtime_id: 'invalid_runtime_id',
	logical_key: 'invalid_logical_key',
	identity_kind: 'invalid_identity_kind',
	source_range: 'invalid_source_range',
	implementation_fingerprint: 'invalid_fingerprint',
};

export const readFunctionMetricsRelease = (
	value: unknown,
	issues: FunctionMetricsIssues,
): string | undefined => {
	if (typeof value !== 'string' || !SOURCE_REVISION_PATTERN.test(value)) {
		issues.add('invalid_source_revision', '$.release');
		return undefined;
	}

	return value;
};

const readDeclaration = (
	value: unknown,
	path: string,
	issues: FunctionMetricsIssues,
): FunctionMetricsDeclaration | undefined => {
	if (!isRecord(value)) {
		issues.add('invalid_type', path);
		return undefined;
	}

	const parsed = functionMetricsDeclarationSchema.safeParse(value);
	if (parsed.success) return parsed.data;

	for (const issue of parsed.error.issues) {
		if (issue.code === 'unrecognized_keys') {
			issues.add('unknown_field', path);
			continue;
		}

		const field = issue.path[0];
		if (field === 'descriptor') {
			parseFunctionIdentityDescriptor(value.descriptor, issues, `${path}.descriptor`);
			continue;
		}

		const code = DECLARATION_ISSUE_CODES[String(field)] ?? 'invalid_type';
		issues.add(code, `${path}.${issue.path.join('.')}`);
	}
	return undefined;
};

export const readFunctionMetricsDeclarations = (
	value: unknown,
	issues: FunctionMetricsIssues,
): FunctionMetricsDeclaration[] | undefined => {
	if (!Array.isArray(value)) {
		issues.add('invalid_type', '$.functions');
		return undefined;
	}
	if (value.length > FUNCTION_METRICS_MAX_FUNCTIONS) {
		issues.add('too_many_functions', '$.functions');
		return undefined;
	}

	const declarations: FunctionMetricsDeclaration[] = [];
	let ok = true;

	for (let index = 0; index < value.length; index++) {
		const declaration = readDeclaration(value[index], `$.functions[${index}]`, issues);
		if (!declaration) ok = false;
		else declarations.push(declaration);
	}

	return ok ? declarations : undefined;
};

export const readFunctionMetricsExecutionTypes = (
	value: unknown,
	issues: FunctionMetricsIssues,
): FunctionMetricsExecutionType[] | undefined => {
	if (!Array.isArray(value)) {
		issues.add('invalid_type', '$.execution_types');
		return undefined;
	}

	if (value.length > FUNCTION_METRICS_MAX_EXECUTION_TYPES) {
		issues.add('too_many_execution_types', '$.execution_types');
		return undefined;
	}

	const types: FunctionMetricsExecutionType[] = [];
	const seen = new Set<string>();
	let ok = true;

	for (let index = 0; index < value.length; index++) {
		const entry = value[index];
		const path = `$.execution_types[${index}]`;

		if (!isRecord(entry)) {
			issues.add('invalid_type', path);
			ok = false;
			continue;
		}
		if (!exactKeys(entry, FUNCTION_METRICS_EXECUTION_TYPE_FIELDS, path, issues)) {
			ok = false;
			continue;
		}
		if (
			typeof entry.execution_key !== 'string' ||
			!isCanonicalFunctionMetricsExecutionKey(entry.execution_key)
		) {
			issues.add('invalid_execution_key', `${path}.execution_key`);
			ok = false;
			continue;
		}
		if (seen.has(entry.execution_key)) {
			issues.add('duplicate_execution_type', `${path}.execution_key`);
			ok = false;
			continue;
		}

		seen.add(entry.execution_key);
		types.push({ execution_key: entry.execution_key });
	}

	return ok ? types : undefined;
};

export const readFunctionMetricsCoverage = (
	value: unknown,
	issues: FunctionMetricsIssues,
): FunctionMetricsCoverage | undefined => {
	if (!isRecord(value)) {
		issues.add('invalid_type', '$.coverage');
		return undefined;
	}
	if (!exactKeys(value, FUNCTION_METRICS_COVERAGE_FIELDS, '$.coverage', issues)) return undefined;
	if (!Array.isArray(value.covered_bucket_starts)) {
		issues.add('coverage_invalid', '$.coverage.covered_bucket_starts');
		return undefined;
	}
	if (value.covered_bucket_starts.length > FUNCTION_METRICS_MAX_COVERED_BUCKETS) {
		issues.add('too_many_buckets', '$.coverage.covered_bucket_starts');
		return undefined;
	}

	const covered: string[] = [];
	let previous = '';

	for (let index = 0; index < value.covered_bucket_starts.length; index++) {
		const entry = value.covered_bucket_starts[index];
		if (typeof entry !== 'string' || parseFunctionMetricsBucketStart(entry) === undefined) {
			issues.add('invalid_bucket_start', `$.coverage.covered_bucket_starts[${index}]`);
			return undefined;
		}
		if (previous && entry <= previous) {
			issues.add('coverage_invalid', `$.coverage.covered_bucket_starts[${index}]`);
			return undefined;
		}

		previous = entry;
		covered.push(entry);
	}

	const counters = {
		skipped_unresolved_execution_type: 0,
		dropped_active_series: 0,
		dropped_byte_budget: 0,
		dropped_queue_budget: 0,
		dropped_late_completion: 0,
		dropped_unexportable: 0,
	};

	for (const field of FUNCTION_METRICS_COVERAGE_COUNTERS) {
		const count = readCount(value[field], `$.coverage.${field}`, issues);
		if (count === undefined) return undefined;
		counters[field] = count;
	}

	return { covered_bucket_starts: covered, ...counters };
};

export const checkFunctionMetricsIdentities = (
	declarations: readonly FunctionMetricsDeclaration[],
	issues: FunctionMetricsIssues,
): void => {
	const runtimeIds = new Set<string>();
	const canonicalByKey = new Map<string, string>();

	for (let index = 0; index < declarations.length; index++) {
		const declaration = declarations[index];
		if (!declaration) continue;

		const path = `$.functions[${index}]`;

		if (!parseFunctionIdentityDescriptor(declaration.descriptor, issues, `${path}.descriptor`)) {
			continue;
		}

		const range = declaration.source_range;
		if (
			range &&
			(range.end_line < range.start_line ||
				(range.end_line === range.start_line && range.end_column < range.start_column))
		) {
			issues.add('invalid_source_range', `${path}.source_range`);
		}

		if (runtimeIds.has(declaration.runtime_id)) {
			issues.add('duplicate_runtime_id', `${path}.runtime_id`);
		}
		runtimeIds.add(declaration.runtime_id);

		const canonical = functionIdentityCanonicalJson(declaration.descriptor);
		if (declaration.logical_key !== functionIdentityKey(declaration.descriptor)) {
			issues.add('identity_key_mismatch', `${path}.logical_key`);
		}
		if (declaration.identity_kind !== declaration.descriptor.identity_kind) {
			issues.add('identity_kind_mismatch', `${path}.identity_kind`);
		}

		const previous = canonicalByKey.get(declaration.logical_key);
		if (previous === undefined) {
			canonicalByKey.set(declaration.logical_key, canonical);
		} else if (previous !== canonical) {
			issues.add('identity_conflict', `${path}.logical_key`);
		} else if (declaration.identity_kind === 'stable') {
			issues.add('duplicate_stable_identity', `${path}.logical_key`);
		}

		if (declaration.descriptor.identity_kind !== 'release_scoped') continue;

		if (declaration.descriptor.declaration_id !== declaration.runtime_id) {
			issues.add('declaration_id_mismatch', `${path}.descriptor.declaration_id`);
		}
	}
};
