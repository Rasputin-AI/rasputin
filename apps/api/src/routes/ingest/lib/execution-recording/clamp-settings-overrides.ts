import {
	EXECUTION_RECORDING_SESSION_OVERRIDE_BOUNDS,
	MAX_REDACT_KEY_LENGTH,
	MAX_REDACT_KEYS,
	MAX_SESSION_EXCLUDE_SOURCE_LENGTH,
	MAX_SESSION_EXCLUDE_SOURCES,
} from '~core/constants';
import type { ExecutionRecorderSessionOverrides } from '~core/data-types';
import { isRecord } from '~utils/is-record';

const SESSION_OVERRIDE_KEYS = [
	'maxDepth',
	'maxObjectKeys',
	'maxArrayElements',
	'maxStringLength',
	'maxSerializedValueBytes',
	'maxCapturedCallsPerFunction',
	'maxExecutionHoldMs',
] as const;

const clampInt = (value: unknown, min: number, max: number): number | undefined => {
	if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
	return Math.min(max, Math.max(min, Math.round(value)));
};

function parseStringList(
	value: unknown,
	maxItems: number,
	maxLength: number,
): string[] | undefined {
	if (!Array.isArray(value)) return undefined;
	const unique: Set<string> = new Set();

	for (const item of value) {
		if (typeof item !== 'string') continue;
		const trimmed = item.trim().slice(0, maxLength);
		if (!trimmed) continue;
		unique.add(trimmed);
		if (unique.size >= maxItems) break;
	}

	return unique.size > 0 ? Array.from(unique) : undefined;
}

function assignLists(target: ExecutionRecorderSessionOverrides, source: Record<string, unknown>) {
	const excludeSources = parseStringList(
		source.excludeSources,
		MAX_SESSION_EXCLUDE_SOURCES,
		MAX_SESSION_EXCLUDE_SOURCE_LENGTH,
	);
	if (excludeSources) target.excludeSources = excludeSources;

	const redactKeys = parseStringList(source.redactKeys, MAX_REDACT_KEYS, MAX_REDACT_KEY_LENGTH);
	if (redactKeys) target.redactKeys = redactKeys;
}

export const clampSettingsOverrides = (
	input: unknown,
): ExecutionRecorderSessionOverrides | null => {
	if (input === undefined || input === null || !isRecord(input)) return null;

	const overrides: ExecutionRecorderSessionOverrides = {};

	for (const key of SESSION_OVERRIDE_KEYS) {
		const bound = EXECUTION_RECORDING_SESSION_OVERRIDE_BOUNDS[key];
		const next = clampInt(input[key], bound.min, bound.max);
		if (next !== undefined) overrides[key] = next;
	}

	assignLists(overrides, input);
	return Object.keys(overrides).length > 0 ? overrides : null;
};

export const mergeRedactKeys = (
	left: readonly string[] | undefined,
	right: readonly string[] | undefined,
): string[] | undefined => {
	return parseStringList(
		[...(left ?? []), ...(right ?? [])],
		MAX_REDACT_KEYS,
		MAX_REDACT_KEY_LENGTH,
	);
};
