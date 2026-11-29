import { RASPUTIN_REDACTED } from '~core/constants';
import { rasputinTagKind } from '~core/lib/runtime-derivation/rasputin-wire-tag';
import { type KnownReplayBinding, REPLAY_PREVIEW } from '~core/lib/runtime-replay';
import { isRecord } from '~utils/is-record';

export type PresentedValueStatus = 'known' | 'redacted' | 'unavailable' | 'partial' | 'omitted';

export type PresentedValueType =
	| 'string'
	| 'number'
	| 'boolean'
	| 'null'
	| 'undefined'
	| 'object'
	| 'array'
	| 'error'
	| 'function';

export type PresentedReplayValue = {
	status: PresentedValueStatus;
	type?: PresentedValueType;
	primitive?: string | number | boolean | null;
	entries?: { key: string; value: PresentedReplayValue }[];
	length?: number;
	items?: PresentedReplayValue[];
	errorName?: string;
	errorMessage?: string;
	preview?: string;
	note?: string;
	detail?: string;
};

const UNAVAILABLE_NOTE = 'Could not determine this value';

const REDACTED_VALUE: PresentedReplayValue = {
	status: 'redacted',
	preview: REPLAY_PREVIEW.redacted,
};

const markerKeys = new Set([
	'__rasputin_type',
	'__rasputin_class',
	'__rasputin_truncated',
	'__rasputin_fields',
	'__reason',
	'__original_length',
	'__serialized_bytes',
]);

const typedObjectEntries = (value: Record<string, unknown>) =>
	Object.entries(value)
		.filter(([key]) => !markerKeys.has(key))
		.map(([key, nested]) => ({ key, value: presentReplayValue(nested) }));

const presentOmitted = (reason?: string): PresentedReplayValue => ({
	status: 'omitted',
	preview: reason === 'process_memory_budget' ? 'omitted (memory budget)' : 'omitted',
});

const isIncomplete = (value: PresentedReplayValue): boolean =>
	value.status === 'partial' ||
	value.status === 'unavailable' ||
	value.status === 'omitted' ||
	value.status === 'redacted';

const withPartial = (value: PresentedReplayValue, detail?: string): PresentedReplayValue => ({
	...value,
	status: value.status === 'known' ? 'partial' : value.status,
	...(detail ? { detail } : {}),
});

const presentTagged = (value: unknown): PresentedReplayValue | null => {
	const kind = rasputinTagKind(value);
	if (!kind || !Array.isArray(value)) return null;
	if (kind === 'redacted') return REDACTED_VALUE;
	if (kind === 'omitted') return presentOmitted();
	if (kind === 'unavailable') {
		const reason = typeof value[2] === 'string' ? value[2] : undefined;
		return { status: 'unavailable', note: UNAVAILABLE_NOTE, ...(reason ? { detail: reason } : {}) };
	}
	if (kind === 'unknown') {
		return { status: 'unavailable', note: UNAVAILABLE_NOTE, detail: 'unknown' };
	}
	if (kind === 'truncated') {
		const payload = value[2];
		const nested =
			isRecord(payload) && 'value' in payload ? presentReplayValue(payload.value) : undefined;
		const originalLength =
			isRecord(payload) && typeof payload.originalLength === 'number'
				? payload.originalLength
				: undefined;
		const base = nested ?? {
			status: 'partial' as const,
			type: 'string' as const,
			preview: 'truncated',
		};
		return withPartial(
			base,
			originalLength != null ? `truncated (${originalLength})` : 'truncated',
		);
	}
	return null;
};

const presentBrowserCaptured = (value: Record<string, unknown>): PresentedReplayValue | null => {
	if (value.kind === 'primitive') {
		const primitive = value.value;
		if (
			typeof primitive !== 'string' &&
			typeof primitive !== 'number' &&
			typeof primitive !== 'boolean'
		) {
			return null;
		}
		const type: PresentedValueType =
			typeof primitive === 'string'
				? 'string'
				: typeof primitive === 'number'
					? 'number'
					: 'boolean';
		const presented: PresentedReplayValue = {
			status: 'known',
			type,
			primitive,
		};
		if (value.truncated === true) {
			const originalLength =
				typeof value.originalLength === 'number' ? value.originalLength : undefined;
			return withPartial(
				presented,
				originalLength != null ? `truncated (${originalLength})` : 'truncated',
			);
		}
		return presented;
	}
	if (value.kind === 'null') return { status: 'known', type: 'null', primitive: null };
	if (value.kind === 'undefined') return { status: 'known', type: 'undefined' };
	if (value.kind === 'hole')
		return { status: 'known', preview: REPLAY_PREVIEW.hole, detail: 'hole' };
	if (value.kind === 'bigint' && typeof value.value === 'string') {
		return { status: 'known', preview: `${value.value}n` };
	}
	if (value.kind === 'redacted') return REDACTED_VALUE;
	if (value.kind === 'accessor') {
		return { status: 'unavailable', preview: REPLAY_PREVIEW.accessor, detail: 'accessor' };
	}
	if (value.kind === 'circular') {
		return { status: 'known', preview: REPLAY_PREVIEW.circular };
	}
	if (value.kind === 'shared') {
		return { status: 'known', preview: REPLAY_PREVIEW.shared };
	}
	if (value.kind === 'struct' && Array.isArray(value.entries)) {
		const entries = value.entries.flatMap((entry) => {
			if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string') return [];
			return [{ key: entry.key, value: presentReplayValue(entry.value) }];
		});
		const reason = typeof value.reason === 'string' ? value.reason.replaceAll('_', ' ') : undefined;
		if (value.array === true) {
			const items = entries.map((entry) => entry.value);
			const presented: PresentedReplayValue = {
				status: 'known',
				type: 'array',
				items,
				length: items.length,
			};
			if (value.truncated === true || items.some(isIncomplete)) {
				return withPartial(
					presented,
					value.truncated === true ? (reason ?? 'truncated') : undefined,
				);
			}
			return presented;
		}
		const presented: PresentedReplayValue = {
			status: 'known',
			type: 'object',
			entries,
		};
		if (value.truncated === true || entries.some((entry) => isIncomplete(entry.value))) {
			return withPartial(presented, value.truncated === true ? (reason ?? 'truncated') : undefined);
		}
		return presented;
	}
	if (value.kind === 'opaque' && typeof value.jsType === 'string') {
		if (value.jsType === 'function') {
			return { status: 'known', type: 'function', preview: REPLAY_PREVIEW.function };
		}
		if (value.array === true) {
			return {
				status: 'unavailable',
				type: 'array',
				preview: REPLAY_PREVIEW.arrayUnavailable,
				detail: 'opaque',
			};
		}
		return {
			status: 'unavailable',
			type: 'object',
			preview: REPLAY_PREVIEW.objectUnavailable,
			detail: 'opaque',
		};
	}
	return null;
};

const presentMarkerObject = (value: Record<string, unknown>): PresentedReplayValue | null => {
	const browserCaptured = presentBrowserCaptured(value);
	if (browserCaptured) return browserCaptured;
	if (value.__rasputin_type === 'Error') {
		const errorName = typeof value.name === 'string' ? value.name : undefined;
		const errorMessage = typeof value.message === 'string' ? value.message : undefined;
		if (errorName === undefined && errorMessage === undefined) {
			return { status: 'unavailable', type: 'error', note: UNAVAILABLE_NOTE, detail: 'unknown' };
		}
		return {
			status: errorName !== undefined && errorMessage !== undefined ? 'known' : 'partial',
			type: 'error',
			...(errorName === undefined ? {} : { errorName }),
			...(errorMessage === undefined ? {} : { errorMessage }),
			...(errorName !== undefined && errorMessage !== undefined
				? {}
				: { preview: errorName ?? 'Error' }),
		};
	}
	if (value.__rasputin_type === 'ErrorReference') {
		return {
			status: 'known',
			type: 'error',
			preview: `same error as call ${String(value.callId ?? '?')}`,
		};
	}
	if (value.__rasputin_type === 'function') {
		return {
			status: 'known',
			type: 'function',
			preview: typeof value.value === 'string' ? value.value : REPLAY_PREVIEW.function,
		};
	}
	if (value.__rasputin_type === 'omitted') {
		const reason = typeof value.__reason === 'string' ? value.__reason : undefined;
		return presentOmitted(reason);
	}
	if (value.__rasputin_type === 'accessor') {
		return { status: 'unavailable', preview: REPLAY_PREVIEW.accessor, detail: 'accessor' };
	}
	if (value.__rasputin_type === 'circular') {
		return { status: 'known', preview: REPLAY_PREVIEW.circular };
	}
	if (value.__rasputin_type === 'undefined') {
		return { status: 'known', type: 'undefined' };
	}
	if (value.__rasputin_type === 'null') {
		return { status: 'known', type: 'null', primitive: null };
	}
	if (typeof value.__rasputin_type === 'string') {
		const typeName = value.__rasputin_type;
		const className =
			typeName === 'instance' && typeof value.__rasputin_class === 'string'
				? value.__rasputin_class
				: typeName;
		if (typeof value.value === 'string' && value.value.length > 0) {
			return { status: 'known', preview: `${className} ${value.value}` };
		}
		const entries = typedObjectEntries(value);
		if (entries.length === 0 && value.__rasputin_truncated !== true) {
			return { status: 'known', preview: className };
		}
		const presented: PresentedReplayValue = {
			status: 'known',
			type: 'object',
			preview: className,
			...(entries.length > 0 ? { entries } : {}),
		};
		const truncated = value.__rasputin_truncated === true;
		const originalLength =
			typeof value.__original_length === 'number' ? value.__original_length : undefined;
		if (truncated || entries.some((entry) => isIncomplete(entry.value))) {
			return withPartial(
				presented,
				truncated && originalLength != null ? `truncated (${originalLength})` : undefined,
			);
		}
		return presented;
	}
	return null;
};

export const presentReplayValue = (value: unknown): PresentedReplayValue => {
	if (value === RASPUTIN_REDACTED) return REDACTED_VALUE;
	const tagged = presentTagged(value);
	if (tagged) return tagged;
	if (value === null) return { status: 'known', type: 'null', primitive: null };
	// Captured JS undefined is a type marker. A missing slot was not retained.
	if (value === undefined) return presentOmitted();
	if (typeof value === 'string') return { status: 'known', type: 'string', primitive: value };
	if (typeof value === 'number') return { status: 'known', type: 'number', primitive: value };
	if (typeof value === 'boolean') return { status: 'known', type: 'boolean', primitive: value };

	if (Array.isArray(value)) {
		const items = value.map(presentReplayValue);
		const partial = items.some(isIncomplete);
		const presented: PresentedReplayValue = {
			status: 'known',
			type: 'array',
			items,
			length: value.length,
		};
		return partial ? withPartial(presented) : presented;
	}

	if (!isRecord(value)) return { status: 'known', preview: String(value) };

	const marker = presentMarkerObject(value);
	if (marker) return marker;

	const truncated = value.__rasputin_truncated === true;
	const originalLength =
		typeof value.__original_length === 'number' ? value.__original_length : undefined;
	const entries = typedObjectEntries(value);
	if (truncated && entries.length === 0 && typeof value.value === 'string') {
		return withPartial(
			{ status: 'known', type: 'string', primitive: value.value },
			originalLength != null ? `truncated (${originalLength})` : 'truncated',
		);
	}
	if (truncated && entries.length === 0) {
		const reason = typeof value.__reason === 'string' ? value.__reason : 'truncated';
		return withPartial(
			{ status: 'known' },
			originalLength != null ? `${reason} (${originalLength})` : reason,
		);
	}

	const nestedPartial = entries.some((entry) => isIncomplete(entry.value));
	const presented: PresentedReplayValue = {
		status: 'known',
		type: 'object',
		entries,
	};
	if (truncated || nestedPartial) {
		return withPartial(
			presented,
			truncated && originalLength != null ? `truncated (${originalLength})` : undefined,
		);
	}
	return presented;
};

export const presentReplayBinding = (binding: KnownReplayBinding): PresentedReplayValue => {
	const presented = presentReplayValue(binding.value);
	if (
		(binding.origin === 'unavailable' || binding.completeness === 'unavailable') &&
		presented.status === 'known'
	) {
		const preview =
			presented.preview ??
			(presented.type === 'object'
				? REPLAY_PREVIEW.objectUnavailable
				: presented.type === 'array'
					? REPLAY_PREVIEW.arrayUnavailable
					: undefined);
		return {
			status: 'unavailable',
			...(presented.type ? { type: presented.type } : {}),
			...(preview ? { preview } : { note: UNAVAILABLE_NOTE }),
			...(presented.detail ? { detail: presented.detail } : {}),
		};
	}
	return presented;
};
