import { isRecord } from '~utils/is-record';
import {
	type CapturedValueCompleteness,
	capturedValueCompleteness,
} from '../runtime-derivation/captured-value-markers';
import { rasputinOmitted } from '../runtime-derivation/rasputin-wire-tag';

type AggregatedRuntimeSearchGroup = {
	call_id: number;
	function_id: string;
	path: string | null;
	line: number | null;
	field_pattern: string;
	value_type: string;
	value_label: string;
	match_count: number;
	example_values: unknown[];
	completeness: CapturedValueCompleteness;
};

export type RuntimeSearchRawMatch = {
	call_id: number;
	function_id: string;
	path: string | null;
	line: number | null;
	field: string;
	value: unknown;
	origin?: 'captured';
};

export type RuntimeInitialEvidenceMode = 'throw' | 'search' | 'fallback';

const ARRAY_SAMPLE_COUNT = 2;
const MAX_OBJECT_KEYS = 12;
const MAX_STRING = 200;
const MAX_DEPTH = 4;
const MAX_EXAMPLE_VALUES = 3;

const PROPERTY_PATH = /(?:path|property)["']?\s*:\s*["']\/(?:[^"'/]+\/)*([^"'/]+)["']/gi;
const EXPECTED_PROPERTY = /Expected property '[^']*\.([^']+)'/gi;
const JSON_POINTER = /"\/(?:[^"]+\/)*([^"/]+)"/g;

const valueGroupingKey = (value: unknown): string => runtimeValueTypeLabel(value);

const truncateString = (value: string): unknown => {
	if (value.length <= MAX_STRING) return value;
	return {
		__rasputin_truncated: true,
		value: value.slice(0, MAX_STRING),
		__original_length: value.length,
	};
};

export const normalizeRuntimeFieldPattern = (field: string): string =>
	field.replace(/\[\d+\]/g, '[*]');

export const runtimeValueTypeLabel = (value: unknown): string => {
	if (value === null) return 'null';
	if (Array.isArray(value)) return 'array';
	return typeof value;
};

const searchGroupCompleteness = (values: unknown[]): CapturedValueCompleteness => {
	const ranks = values.map(capturedValueCompleteness);
	if (ranks.every((rank) => rank === 'exact')) return 'exact';
	if (ranks.every((rank) => rank === 'unavailable')) return 'unavailable';
	return 'partial';
};

export const runtimeValueLabel = (values: unknown[]): string => {
	const type = runtimeValueTypeLabel(values[0]);
	if (type === 'number' || type === 'boolean') {
		const distinct = new Set(values.map((value) => String(value)));
		if (distinct.size === 1) return `${type}: ${String(values[0])}`;
	}
	if (type === 'string' && values.length > 0) {
		return 'string';
	}
	return type;
};

export const aggregateRuntimeSearchMatches = (
	matches: RuntimeSearchRawMatch[],
): AggregatedRuntimeSearchGroup[] => {
	const grouped = new Map<string, RuntimeSearchRawMatch & { values: unknown[]; count: number }>();

	for (const match of matches) {
		const fieldPattern = normalizeRuntimeFieldPattern(match.field);
		const key = `${match.call_id}\0${fieldPattern}\0${valueGroupingKey(match.value)}\0${match.origin ?? 'captured'}`;
		const existing = grouped.get(key);
		if (existing) {
			existing.count += 1;
			if (
				existing.values.length < MAX_EXAMPLE_VALUES &&
				!existing.values.some((value) => JSON.stringify(value) === JSON.stringify(match.value))
			) {
				existing.values.push(match.value);
			}
			continue;
		}

		grouped.set(key, {
			...match,
			field: fieldPattern,
			values: [match.value],
			count: 1,
		});
	}

	return [...grouped.values()]
		.sort((left, right) => left.call_id - right.call_id || left.field.localeCompare(right.field))
		.map((entry) => ({
			call_id: entry.call_id,
			function_id: entry.function_id,
			path: entry.path,
			line: entry.line,
			field_pattern: entry.field,
			value_type: runtimeValueTypeLabel(entry.values[0]),
			value_label: runtimeValueLabel(entry.values),
			match_count: entry.count,
			example_values: entry.values.slice(0, MAX_EXAMPLE_VALUES),
			completeness: searchGroupCompleteness(entry.values),
		}));
};

const summarizeBrowserEnvelope = (
	value: Record<string, unknown>,
	depth: number,
): unknown | undefined => {
	if (value.kind === 'opaque' || value.kind === 'accessor' || value.kind === 'redacted') {
		return value;
	}
	if (
		value.kind === 'primitive' ||
		value.kind === 'null' ||
		value.kind === 'undefined' ||
		value.kind === 'hole'
	) {
		return value;
	}
	if (value.kind !== 'struct' || !Array.isArray(value.entries)) return undefined;
	if (depth >= MAX_DEPTH) {
		return {
			kind: 'struct',
			...(value.array === true ? { array: true } : {}),
			entries: [],
			truncated: true,
			reason: 'max_depth',
		};
	}
	const kept = value.entries.slice(0, MAX_OBJECT_KEYS);
	return {
		kind: 'struct',
		...(value.array === true ? { array: true } : {}),
		entries: kept.map((entry) => {
			if (!entry || typeof entry !== 'object') return entry;
			if (!('value' in entry)) return entry;
			return { ...entry, value: summarizeAgentRuntimeValue(entry.value, depth + 1) };
		}),
		truncated: value.truncated === true || value.entries.length > MAX_OBJECT_KEYS,
		...(value.truncated === true && typeof value.reason === 'string'
			? { reason: value.reason }
			: value.entries.length > MAX_OBJECT_KEYS
				? { reason: 'max_keys' }
				: {}),
	};
};

export const summarizeAgentRuntimeValue = (value: unknown, depth = 0): unknown => {
	if (value === undefined) return rasputinOmitted();
	if (value === null || typeof value !== 'object') {
		if (typeof value === 'string') return truncateString(value);
		return value;
	}

	if (isRecord(value)) {
		const browser = summarizeBrowserEnvelope(value, depth);
		if (browser !== undefined) return browser;
	}

	if (depth >= MAX_DEPTH) {
		return {
			__rasputin_truncated: true,
			preview: Array.isArray(value) ? `Array(${value.length})` : 'Object',
		};
	}

	if (Array.isArray(value)) {
		if (value.length === 0) return { kind: 'array', length: 0, samples: [], remaining_items: 0 };
		const samples = value
			.slice(0, ARRAY_SAMPLE_COUNT)
			.map((item) => summarizeAgentRuntimeValue(item, depth + 1));
		return {
			kind: 'array',
			length: value.length,
			samples,
			remaining_items: Math.max(0, value.length - samples.length),
		};
	}

	const entries = Object.entries(value);
	const bound: Record<string, unknown> = {};
	for (const [key, nested] of entries.slice(0, MAX_OBJECT_KEYS)) {
		bound[key] = summarizeAgentRuntimeValue(nested, depth + 1);
	}
	if (entries.length > MAX_OBJECT_KEYS) {
		bound.__rasputin_truncated = true;
		bound.__original_length = entries.length;
	}
	return bound;
};

export const runtimeSearchQueriesFromErrorText = (text: string): string[] => {
	const queries = new Set<string>();

	for (const match of text.matchAll(PROPERTY_PATH)) {
		if (match[1]) queries.add(match[1]);
	}
	for (const match of text.matchAll(EXPECTED_PROPERTY)) {
		if (match[1]) queries.add(match[1]);
	}
	for (const match of text.matchAll(JSON_POINTER)) {
		if (match[1] && !/^\d+$/.test(match[1])) queries.add(match[1]);
	}

	return [...queries];
};

export const runtimeSearchQueriesFromErrors = (messages: string[]): string[] => {
	const queries = new Set<string>();
	for (const message of messages) {
		for (const query of runtimeSearchQueriesFromErrorText(message)) {
			queries.add(query);
		}
	}
	return [...queries];
};

export const resolveRuntimeInitialEvidenceMode = (input: {
	hasThrow: boolean;
	errorMessages: string[];
}): RuntimeInitialEvidenceMode => {
	if (input.hasThrow) return 'throw';
	if (runtimeSearchQueriesFromErrors(input.errorMessages).length > 0) return 'search';
	return 'fallback';
};
