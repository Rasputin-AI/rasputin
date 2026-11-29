import { isRecord } from '~utils/is-record';
import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';
import { isRasputinTaggedValue, rasputinTagKind } from './rasputin-wire-tag';

export type CapturedValueCompleteness = 'exact' | 'partial' | 'unavailable';

const worseCompleteness = (
	current: CapturedValueCompleteness,
	next: CapturedValueCompleteness,
): CapturedValueCompleteness => {
	if (current === 'partial' || next === 'partial') return 'partial';
	if (current === 'unavailable' || next === 'unavailable') return 'partial';
	return 'exact';
};

const completenessOfChildren = (values: unknown[]): CapturedValueCompleteness => {
	let completeness: CapturedValueCompleteness = 'exact';
	for (const item of values) {
		completeness = worseCompleteness(completeness, capturedValueCompleteness(item));
		if (completeness === 'partial') return 'partial';
	}
	return completeness;
};

const browserEnvelopeCompleteness = (
	value: Record<string, unknown>,
): CapturedValueCompleteness | null => {
	if (value.kind === 'opaque' || value.kind === 'accessor') return 'unavailable';
	if (value.kind === 'redacted') return 'partial';
	if (value.kind === 'primitive') return value.truncated === true ? 'partial' : 'exact';
	if (
		value.kind === 'null' ||
		value.kind === 'undefined' ||
		value.kind === 'hole' ||
		value.kind === 'bigint' ||
		value.kind === 'circular' ||
		value.kind === 'shared'
	) {
		return 'exact';
	}
	if (value.kind === 'struct' && Array.isArray(value.entries)) {
		const children = value.entries.flatMap((entry) => {
			if (!entry || typeof entry !== 'object' || !('value' in entry)) return [];
			return [entry.value];
		});
		const nested = completenessOfChildren(children);
		return value.truncated === true ? 'partial' : nested;
	}
	return null;
};

export const capturedValueCompleteness = (value: unknown): CapturedValueCompleteness => {
	if (value === undefined) return 'unavailable';
	if (value === RASPUTIN_REDACTED) return 'partial';
	const tagged = rasputinTagKind(value);
	if (tagged === 'unknown' || tagged === 'unavailable' || tagged === 'omitted') {
		return 'unavailable';
	}
	if (tagged === 'truncated' || tagged === 'redacted') return 'partial';
	if (isRasputinTaggedValue(value)) return 'partial';
	if (Array.isArray(value)) return completenessOfChildren(value);
	if (!isRecord(value)) return 'exact';
	const browser = browserEnvelopeCompleteness(value);
	if (browser) return browser;
	if (value.__rasputin_truncated === true) return 'partial';
	if (value.__rasputin_type === 'omitted' || value.__rasputin_type === 'accessor') {
		return 'unavailable';
	}
	if (value.__rasputin_type === 'unserializable') return 'unavailable';
	for (const key of Object.keys(value)) {
		const descriptor = Object.getOwnPropertyDescriptor(value, key);
		if (!descriptor || descriptor.get || descriptor.set) return 'partial';
		if (capturedValueCompleteness(descriptor.value) !== 'exact') return 'partial';
	}
	return 'exact';
};
