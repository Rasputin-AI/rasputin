import { isRecord } from '~utils/is-record';
import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';
import {
	type CapturedValueCompleteness,
	capturedValueCompleteness,
} from '../runtime-derivation/captured-value-markers';
import { rasputinTagKind } from '../runtime-derivation/rasputin-wire-tag';
import {
	REPLAY_PREVIEW,
	replayCollectionPreview,
	withPartialPreview,
} from './replay-value-preview-label';

type ReplayValueView =
	| { kind: 'primitive'; text: string }
	| { kind: 'redacted' }
	| { kind: 'error'; name: string; message: string }
	| { kind: 'marker'; label: string }
	| { kind: 'object'; entries: [string, unknown][] }
	| { kind: 'array'; items: unknown[] };

const markerLabel = (value: Record<string, unknown>): string => {
	const type = String(value.__rasputin_type);
	if (type === 'omitted') return omittedLabel(value.__reason);
	if (type === 'ErrorReference') return `same error as call ${String(value.callId ?? '?')}`;
	if (type === 'instance' && typeof value.__rasputin_class === 'string') {
		return value.__rasputin_class;
	}
	if (typeof value.value === 'string' && value.value.length > 0) return `${type} ${value.value}`;
	return type;
};

const omittedLabel = (reason: unknown): string => {
	if (reason === 'process_memory_budget') return 'omitted (memory budget)';
	return 'omitted';
};

const truncatedLabel = (value: Record<string, unknown>): string => {
	const reason =
		typeof value.__reason === 'string' ? value.__reason.replaceAll('_', ' ') : 'truncated';
	if (typeof value.value === 'string') return `${reason}: ${value.value}`;
	if (typeof value.__original_length === 'number') {
		return `${reason} (${value.__original_length})`;
	}
	return reason;
};

const isStructEntry = (entry: unknown): entry is { key: string; value: unknown } => {
	if (!entry || typeof entry !== 'object') return false;
	return 'key' in entry && typeof entry.key === 'string';
};

const structEntries = (value: Record<string, unknown>): [string, unknown][] => {
	if (!Array.isArray(value.entries)) return [];
	const entries: [string, unknown][] = [];
	for (const entry of value.entries) {
		if (!isStructEntry(entry)) continue;
		entries.push([entry.key, entry.value]);
	}
	return entries;
};

const collectionCompleteness = (
	completeness: CapturedValueCompleteness,
): 'known' | 'partial' | 'unavailable' => {
	if (completeness === 'partial') return 'partial';
	if (completeness === 'unavailable') return 'unavailable';
	return 'known';
};

export const describeReplayValue = (value: unknown): ReplayValueView => {
	if (value === RASPUTIN_REDACTED) return { kind: 'redacted' };
	const tagged = rasputinTagKind(value);
	if (tagged === 'redacted') return { kind: 'redacted' };
	if (tagged === 'unknown') return { kind: 'marker', label: 'unknown' };
	if (tagged === 'unavailable') {
		const reason = Array.isArray(value) ? value[2] : '';
		return { kind: 'marker', label: `unavailable (${String(reason ?? '')})` };
	}
	if (tagged === 'truncated') return { kind: 'marker', label: 'truncated' };
	if (tagged === 'omitted') return { kind: 'marker', label: 'omitted' };
	if (value === null) return { kind: 'primitive', text: 'null' };
	if (value === undefined) return { kind: 'marker', label: 'omitted' };
	if (typeof value === 'string') return { kind: 'primitive', text: JSON.stringify(value) };
	if (typeof value === 'number' || typeof value === 'boolean') {
		return { kind: 'primitive', text: String(value) };
	}
	if (Array.isArray(value)) return { kind: 'array', items: value };

	if (isRecord(value)) {
		if (value.kind === 'primitive') return describeReplayValue(value.value);
		if (value.kind === 'null') return { kind: 'primitive', text: 'null' };
		if (value.kind === 'undefined') return { kind: 'marker', label: 'undefined' };
		if (value.kind === 'hole') return { kind: 'marker', label: REPLAY_PREVIEW.hole };
		if (value.kind === 'bigint' && typeof value.value === 'string') {
			return { kind: 'marker', label: `${value.value}n` };
		}
		if (value.kind === 'redacted') return { kind: 'redacted' };
		if (value.kind === 'accessor') return { kind: 'marker', label: REPLAY_PREVIEW.accessor };
		if (value.kind === 'circular') return { kind: 'marker', label: REPLAY_PREVIEW.circular };
		if (value.kind === 'shared') return { kind: 'marker', label: REPLAY_PREVIEW.shared };
		if (value.kind === 'opaque' && typeof value.jsType === 'string') {
			if (value.array === true) return { kind: 'marker', label: REPLAY_PREVIEW.arrayUnavailable };
			if (value.jsType === 'function') return { kind: 'marker', label: REPLAY_PREVIEW.function };
			return { kind: 'marker', label: REPLAY_PREVIEW.objectUnavailable };
		}
		if (value.kind === 'struct' && Array.isArray(value.entries)) {
			const entries = structEntries(value);
			if (value.array === true) {
				return { kind: 'array', items: entries.map(([, nested]) => nested) };
			}
			return { kind: 'object', entries };
		}
		if (value.__rasputin_type === 'Error') {
			const name = typeof value.name === 'string' ? value.name : undefined;
			const message = typeof value.message === 'string' ? value.message : undefined;
			if (name === undefined && message === undefined) {
				return { kind: 'marker', label: 'unknown' };
			}
			return {
				kind: 'error',
				name: name ?? 'unknown',
				message: message ?? '',
			};
		}
		if (typeof value.__rasputin_type === 'string') {
			return { kind: 'marker', label: markerLabel(value) };
		}
		if (value.__rasputin_truncated === true) {
			return { kind: 'marker', label: truncatedLabel(value) };
		}
		return {
			kind: 'object',
			entries: Object.entries(value),
		};
	}

	return { kind: 'primitive', text: String(value) };
};

export const replayValueSummary = (value: unknown): string => {
	const described = describeReplayValue(value);
	const completeness = capturedValueCompleteness(value);

	if (described.kind === 'primitive') return described.text;
	if (described.kind === 'redacted') return REPLAY_PREVIEW.redacted;
	if (described.kind === 'error') {
		const base = described.message ? `${described.name}: ${described.message}` : described.name;
		return completeness === 'partial' ? withPartialPreview(base) : base;
	}
	if (described.kind === 'marker') {
		if (
			completeness === 'partial' &&
			isRecord(value) &&
			value.__rasputin_truncated === true &&
			typeof value.__rasputin_type !== 'string'
		) {
			return described.label;
		}
		return completeness === 'partial' ? withPartialPreview(described.label) : described.label;
	}
	if (described.kind === 'array') {
		return replayCollectionPreview({
			kind: 'array',
			completeness: collectionCompleteness(completeness),
			size: described.items.length,
		});
	}
	return replayCollectionPreview({
		kind: 'object',
		completeness: collectionCompleteness(completeness),
		size: described.entries.length,
	});
};
