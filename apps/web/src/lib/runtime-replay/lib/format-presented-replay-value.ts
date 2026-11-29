import {
	REPLAY_PREVIEW,
	replayCollectionPreview,
	withPartialPreview,
} from '~core/lib/runtime-replay';
import type { PresentedReplayValue } from './present-replay-value';

const isAbsentCapture = (value: PresentedReplayValue): boolean =>
	value.status === 'redacted' || value.status === 'unavailable' || value.status === 'omitted';

const collectionCompleteness = (
	status: PresentedReplayValue['status'],
): 'known' | 'partial' | 'unavailable' => {
	if (status === 'partial') return 'partial';
	if (status === 'unavailable') return 'unavailable';
	return 'known';
};

export const presentedReplayValuePreview = (value: PresentedReplayValue): string => {
	if (value.status === 'redacted') return value.preview ?? REPLAY_PREVIEW.redacted;
	if (value.status === 'unavailable') {
		return value.preview ?? value.note ?? 'Could not determine this value';
	}
	if (value.status === 'omitted') return value.preview ?? 'omitted';
	if (value.preview) {
		return value.status === 'partial' ? withPartialPreview(value.preview) : value.preview;
	}
	switch (value.type) {
		case 'string': {
			const text = JSON.stringify(value.primitive);
			return value.status === 'partial' ? withPartialPreview(text) : text;
		}
		case 'number':
		case 'boolean':
			return String(value.primitive);
		case 'null':
			return 'null';
		case 'undefined':
			return 'undefined';
		case 'function':
			return REPLAY_PREVIEW.function;
		case 'error':
			return value.errorName ?? value.preview ?? value.note ?? 'unknown';
		case 'array':
			return replayCollectionPreview({
				kind: 'array',
				completeness: collectionCompleteness(value.status),
				size: value.length ?? value.items?.length,
			});
		case 'object':
			return replayCollectionPreview({
				kind: 'object',
				completeness: collectionCompleteness(value.status),
				size: value.entries?.length ?? 0,
			});
		default:
			if (value.status !== 'partial') return '';
			return value.detail ? value.detail.replaceAll('_', ' ') : 'partial';
	}
};

export const presentedReplayValueExpandable = (value: PresentedReplayValue): boolean => {
	if (isAbsentCapture(value)) return false;
	if (value.type === 'object') return Boolean(value.entries && value.entries.length > 0);
	if (value.type === 'array') return Boolean(value.items && value.items.length > 0);
	return false;
};

export const presentedReplayValueClass = (value: PresentedReplayValue): string => {
	if (isAbsentCapture(value)) return 'text-foreground-lighter';
	if (value.type === 'object' || value.type === 'array') return 'text-foreground-lighter';
	if (value.preview && value.type !== 'error' && value.type !== 'function') {
		return 'text-pill-info-fg';
	}
	switch (value.type) {
		case 'string':
		case 'number':
		case 'boolean':
		case 'null':
		case 'undefined':
			return 'text-pill-info-fg';
		case 'error':
			return 'text-pill-error-fg';
		default:
			return 'text-foreground-lighter';
	}
};
