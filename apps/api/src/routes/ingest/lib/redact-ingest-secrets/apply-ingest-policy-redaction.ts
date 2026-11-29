import { RASPUTIN_REDACTED } from '~core/constants';
import type { IngestEvent } from '~core/data-types';
import { rasputinTagKind } from '~core/lib/runtime-derivation/rasputin-wire-tag';
import {
	isKnownBrowserCapture,
	redactCapturedValue,
} from '~core/lib/runtime-derivation/redact-captured-value';
import type { RuntimeExecutionState } from '~db/schemas';
import { isRecord } from '~utils/is-record';
import { propertyNameLooksLikeUrl, redactUrlLikeString } from './redact-url-like-string';
import { compileRedactKeys, keyIsRedacted } from './sensitive-captured-key';

const PROTOCOL_OBJECT_KEYS = new Set([
	'__rasputin_type',
	'__rasputin_truncated',
	'__rasputin_fields',
	'__rasputin_class',
	'__reason',
	'__original_length',
	'__serialized_bytes',
	'__proto__',
]);

const SKIP_RASPUTIN_TYPES = new Set([
	'-0',
	'-Infinity',
	'ErrorReference',
	'Infinity',
	'NaN',
	'Promise',
	'Proxy',
	'accessor',
	'bigint',
	'circular',
	'hole',
	'omitted',
	'undefined',
	'unserializable',
]);

const ERROR_FIELDS = ['message', 'stack', 'code', 'cause', 'statusCode'] as const;

type Policy = ReadonlySet<string>;

const alreadyMasked = (value: unknown): boolean => {
	if (value === RASPUTIN_REDACTED) return true;
	const tagged = rasputinTagKind(value);
	if (
		tagged === 'redacted' ||
		tagged === 'omitted' ||
		tagged === 'unknown' ||
		tagged === 'unavailable'
	) {
		return true;
	}
	return isRecord(value) && (value.kind === 'redacted' || value.kind === 'opaque');
};

const ownString = (value: Record<string, unknown>, key: string): string | undefined => {
	const field = value[key];
	return typeof field === 'string' ? field : undefined;
};

const browserPrimitiveString = (value: unknown): string | undefined => {
	if (!isRecord(value) || value.kind !== 'primitive' || typeof value.value !== 'string') {
		return undefined;
	}
	return value.value;
};

const redactStringIfUrlLike = (
	text: string,
	enclosingKey: string | undefined,
	policy: Policy,
): string => {
	if (!enclosingKey || !propertyNameLooksLikeUrl(enclosingKey)) return text;
	return redactUrlLikeString(text, policy);
};

const pairLabelOf = (value: Record<string, unknown>): string | undefined => {
	const name = ownString(value, 'name') ?? ownString(value, 'key');
	if (name !== undefined) return name;
	return browserPrimitiveString(value.name) ?? browserPrimitiveString(value.key);
};

const redactCaptured = (
	value: unknown,
	setValue: (next: unknown) => void,
	enclosingKey: string | undefined,
	policy: Policy,
): void => {
	if (alreadyMasked(value)) return;

	if (enclosingKey !== undefined && keyIsRedacted(enclosingKey, policy)) {
		setValue(redactCapturedValue(value));
		return;
	}

	if (typeof value === 'string') {
		const next = redactStringIfUrlLike(value, enclosingKey, policy);
		if (next !== value) setValue(next);
		return;
	}

	if (value === null || value === undefined) return;
	if (typeof value !== 'object') return;

	const tagged = rasputinTagKind(value);
	if (tagged === 'truncated' && Array.isArray(value) && isRecord(value[2]) && 'value' in value[2]) {
		const payload = value[2];
		redactCaptured(
			payload.value,
			(next) => {
				payload.value = next;
			},
			enclosingKey,
			policy,
		);
		return;
	}

	if (Array.isArray(value)) {
		redactArray(value, policy);
		return;
	}

	if (!isRecord(value)) return;

	if (isKnownBrowserCapture(value)) {
		redactBrowserCapture(value, setValue, enclosingKey, policy);
		return;
	}

	if (typeof value.__rasputin_type === 'string') {
		redactRasputinEnvelope(value, enclosingKey, policy);
		return;
	}

	if (value.__rasputin_truncated === true && typeof value.value === 'string') {
		const next = redactStringIfUrlLike(value.value, enclosingKey, policy);
		if (next !== value.value) value.value = next;
		redactEscapedFields(value, policy);
		return;
	}

	redactPlainObject(value, policy);
};

const redactArray = (value: unknown[], policy: Policy): void => {
	let redactNext = false;
	for (let index = 0; index < value.length; index++) {
		const item = value[index];
		if (redactNext) {
			if (!alreadyMasked(item)) value[index] = redactCapturedValue(item);
			redactNext = false;
			continue;
		}
		redactCaptured(
			item,
			(next) => {
				value[index] = next;
			},
			undefined,
			policy,
		);
		redactNext = typeof item === 'string' && keyIsRedacted(item, policy);
	}
};

const redactEscapedFields = (value: Record<string, unknown>, policy: Policy): void => {
	const escaped = value.__rasputin_fields;
	if (!Array.isArray(escaped)) return;
	for (const field of escaped) {
		if (!isRecord(field) || typeof field.name !== 'string') continue;
		if (keyIsRedacted(field.name, policy)) {
			if (!alreadyMasked(field.value)) field.value = redactCapturedValue(field.value);
			continue;
		}
		redactCaptured(
			field.value,
			(next) => {
				field.value = next;
			},
			field.name,
			policy,
		);
	}
};

const redactPlainObject = (value: Record<string, unknown>, policy: Policy): void => {
	const pairLabel = pairLabelOf(value);
	const pairIsSensitive = pairLabel !== undefined && keyIsRedacted(pairLabel, policy);
	for (const key of Object.keys(value)) {
		if (PROTOCOL_OBJECT_KEYS.has(key) || key.startsWith('__rasputin_')) continue;
		if (key === 'value' && pairIsSensitive) {
			if (!alreadyMasked(value[key])) value[key] = redactCapturedValue(value[key]);
			continue;
		}
		redactCaptured(
			value[key],
			(next) => {
				value[key] = next;
			},
			key,
			policy,
		);
	}
	redactEscapedFields(value, policy);
};

const redactMapEntries = (entries: unknown, policy: Policy): void => {
	if (!Array.isArray(entries)) return;
	for (const entry of entries) {
		if (!Array.isArray(entry) || entry.length < 2) continue;
		const mapKey = entry[0];
		if (typeof mapKey === 'string' && keyIsRedacted(mapKey, policy)) {
			if (!alreadyMasked(entry[1])) entry[1] = redactCapturedValue(entry[1]);
			continue;
		}
		redactCaptured(
			mapKey,
			(next) => {
				entry[0] = next;
			},
			undefined,
			policy,
		);
		redactCaptured(
			entry[1],
			(next) => {
				entry[1] = next;
			},
			typeof mapKey === 'string' ? mapKey : undefined,
			policy,
		);
	}
};

const redactRasputinEnvelope = (
	value: Record<string, unknown>,
	enclosingKey: string | undefined,
	policy: Policy,
): void => {
	const type = value.__rasputin_type;
	if (typeof type !== 'string' || SKIP_RASPUTIN_TYPES.has(type)) return;

	if (type === 'Error') {
		for (const field of ERROR_FIELDS) {
			if (!(field in value)) continue;
			redactCaptured(
				value[field],
				(next) => {
					value[field] = next;
				},
				field,
				policy,
			);
		}
		redactEscapedFields(value, policy);
		return;
	}

	if (type === 'Map') {
		redactMapEntries(value.entries, policy);
		return;
	}

	if (type === 'Set' && Array.isArray(value.values)) {
		redactArray(value.values, policy);
		return;
	}

	if (typeof value.value === 'string') {
		const next = redactStringIfUrlLike(value.value, enclosingKey, policy);
		if (next !== value.value) value.value = next;
		redactEscapedFields(value, policy);
		return;
	}

	if ('value' in value) {
		redactCaptured(
			value.value,
			(next) => {
				value.value = next;
			},
			enclosingKey,
			policy,
		);
	}

	redactPlainObject(value, policy);
};

const redactBrowserStruct = (value: Record<string, unknown>, policy: Policy): void => {
	if (!Array.isArray(value.entries)) return;
	let pairLabel: string | undefined;
	for (const entry of value.entries) {
		if (!isRecord(entry) || (entry.key !== 'name' && entry.key !== 'key')) continue;
		const label = browserPrimitiveString(entry.value);
		if (label !== undefined) {
			pairLabel = label;
			break;
		}
	}
	const pairIsSensitive = pairLabel !== undefined && keyIsRedacted(pairLabel, policy);

	for (const entry of value.entries) {
		if (!isRecord(entry) || typeof entry.key !== 'string') continue;
		if (entry.key === 'value' && pairIsSensitive) {
			if (!alreadyMasked(entry.value)) entry.value = { kind: 'redacted' };
			continue;
		}
		redactCaptured(
			entry.value,
			(next) => {
				entry.value = next;
			},
			entry.key,
			policy,
		);
	}
};

const redactBrowserCapture = (
	value: Record<string, unknown>,
	setValue: (next: unknown) => void,
	enclosingKey: string | undefined,
	policy: Policy,
): void => {
	if (value.kind === 'primitive' && typeof value.value === 'string') {
		const next = redactStringIfUrlLike(value.value, enclosingKey, policy);
		if (next !== value.value) value.value = next;
		return;
	}
	if (value.kind === 'struct') {
		redactBrowserStruct(value, policy);
		return;
	}
	if (value.kind === 'accessor' || value.kind === 'opaque' || value.kind === 'circular') return;
	if (enclosingKey !== undefined && keyIsRedacted(enclosingKey, policy)) {
		setValue({ kind: 'redacted' });
	}
};

const redactRuntimeState = (state: RuntimeExecutionState, policy: Policy): void => {
	if (state.notes) {
		const notes = state.notes;
		for (let index = 0; index < notes.length; index++) {
			redactCaptured(
				notes[index],
				(next) => {
					notes[index] = typeof next === 'string' ? next : RASPUTIN_REDACTED;
				},
				undefined,
				policy,
			);
		}
	}

	if ('input' in state) {
		redactCaptured(
			state.input,
			(next) => {
				state.input = next;
			},
			undefined,
			policy,
		);
	}

	for (const runtimeEvent of state.events) {
		if (runtimeEvent.type === 'function_enter' && runtimeEvent.args) {
			const args = runtimeEvent.args;
			for (let index = 0; index < args.length; index++) {
				redactCaptured(
					args[index],
					(next) => {
						args[index] = next;
					},
					undefined,
					policy,
				);
			}
		}
		if (runtimeEvent.type === 'function_exit' && 'returnValue' in runtimeEvent) {
			redactCaptured(
				runtimeEvent.returnValue,
				(next) => {
					runtimeEvent.returnValue = next;
				},
				undefined,
				policy,
			);
		}
		if (runtimeEvent.type === 'function_throw' && 'error' in runtimeEvent) {
			redactCaptured(
				runtimeEvent.error,
				(next) => {
					runtimeEvent.error = next;
				},
				undefined,
				policy,
			);
		}
		if (
			(runtimeEvent.type === 'awaited' || runtimeEvent.type === 'expression_observed') &&
			'value' in runtimeEvent
		) {
			redactCaptured(
				runtimeEvent.value,
				(next) => {
					runtimeEvent.value = next;
				},
				undefined,
				policy,
			);
		}
	}
};

export const applyRuntimeStatePolicyRedaction = (
	state: RuntimeExecutionState,
	redactKeys: readonly string[] | undefined,
): void => {
	redactRuntimeState(state, compileRedactKeys(redactKeys));
};

export const applyIngestPolicyRedaction = (
	events: IngestEvent[],
	redactKeys: readonly string[] | undefined,
): void => {
	for (const event of events) {
		if (event.runtime_state) applyRuntimeStatePolicyRedaction(event.runtime_state, redactKeys);
	}
};
