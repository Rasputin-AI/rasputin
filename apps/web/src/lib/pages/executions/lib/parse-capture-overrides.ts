import { EXECUTION_RECORDING_SESSION_OVERRIDE_BOUNDS } from '~core/constants';
import type { ExecutionRecorderSettings } from '~core/data-types';

const BOUNDS = EXECUTION_RECORDING_SESSION_OVERRIDE_BOUNDS;

const NUMBER_FIELDS = [
	['maxDepth', BOUNDS.maxDepth],
	['maxObjectKeys', BOUNDS.maxObjectKeys],
	['maxArrayElements', BOUNDS.maxArrayElements],
	['maxStringLength', BOUNDS.maxStringLength],
	['maxSerializedValueBytes', BOUNDS.maxSerializedValueBytes],
	['maxCapturedCallsPerFunction', BOUNDS.maxCapturedCallsPerFunction],
	['maxExecutionHoldMs', BOUNDS.maxExecutionHoldMs],
] as const;

type CaptureOverrideParseResult =
	| { ok: true; overrides?: ExecutionRecorderSettings }
	| { ok: false; errors: CaptureOverrideFieldErrors };

export type CaptureOverrideFields = {
	maxDepth: string;
	maxObjectKeys: string;
	maxArrayElements: string;
	maxStringLength: string;
	maxSerializedValueBytes: string;
	maxCapturedCallsPerFunction: string;
	maxExecutionHoldMs: string;
	excludeSources: string;
	redactKeys: string;
};

export type CaptureOverrideFieldErrors = Partial<
	Record<
		| 'maxDepth'
		| 'maxObjectKeys'
		| 'maxArrayElements'
		| 'maxStringLength'
		| 'maxSerializedValueBytes'
		| 'maxCapturedCallsPerFunction'
		| 'maxExecutionHoldMs',
		string
	>
>;

const parseCommaList = (value: string): string[] | undefined => {
	const items = value
		.split(/[\n,]/)
		.map((item) => item.trim())
		.filter(Boolean);

	return items.length > 0 ? items : undefined;
};

const rangeError = (min: number, max: number) =>
	`Pick between ${min.toLocaleString('en-US')} and ${max.toLocaleString('en-US')}`;

const optionalInt = (
	value: string,
	min: number,
	max: number,
): { error: string } | { value?: number } => {
	if (!value.trim()) return {};

	const parsed = Number(value);
	if (!Number.isFinite(parsed)) return { error: rangeError(min, max) };

	const rounded = Math.round(parsed);
	if (rounded < min || rounded > max) return { error: rangeError(min, max) };

	return { value: rounded };
};

export const emptyCaptureOverrideFields = (): CaptureOverrideFields => ({
	maxDepth: '',
	maxObjectKeys: '',
	maxArrayElements: '',
	maxStringLength: '',
	maxSerializedValueBytes: '',
	maxCapturedCallsPerFunction: '',
	maxExecutionHoldMs: '',
	excludeSources: '',
	redactKeys: '',
});

export const parseCaptureOverrides = (
	fields: CaptureOverrideFields,
): CaptureOverrideParseResult => {
	const overrides: ExecutionRecorderSettings = {};
	const errors: CaptureOverrideFieldErrors = {};

	for (const [key, bound] of NUMBER_FIELDS) {
		const parsed = optionalInt(fields[key], bound.min, bound.max);
		if ('error' in parsed) errors[key] = parsed.error;
		else if (parsed.value !== undefined) overrides[key] = parsed.value;
	}

	const excludeSources = parseCommaList(fields.excludeSources);
	const redactKeys = parseCommaList(fields.redactKeys);

	if (excludeSources) overrides.excludeSources = excludeSources;
	if (redactKeys) overrides.redactKeys = redactKeys;

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return Object.keys(overrides).length > 0 ? { ok: true, overrides } : { ok: true };
};
