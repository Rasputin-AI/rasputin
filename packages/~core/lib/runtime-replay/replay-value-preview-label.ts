import { RASPUTIN_REDACTED } from '../../constants/rasputin-redacted';

export const REPLAY_PREVIEW = {
	function: 'ƒ',
	hole: 'empty',
	accessor: 'Accessor · not evaluated',
	circular: 'Circular reference',
	shared: 'Shared reference',
	redacted: RASPUTIN_REDACTED,
	objectUnavailable: 'Object · unavailable',
	arrayUnavailable: 'Array · unavailable',
} as const;

export const withPartialPreview = (label: string): string => {
	return label.includes(' · ') ? label : `${label} · partial`;
};

export const replayCollectionPreview = (input: {
	kind: 'object' | 'array';
	completeness: 'known' | 'partial' | 'unavailable';
	size?: number;
}): string => {
	if (input.kind === 'array') {
		if (input.completeness === 'unavailable') return REPLAY_PREVIEW.arrayUnavailable;
		if (input.completeness === 'partial') {
			return input.size && input.size > 0 ? `Array(${input.size}) · partial` : 'Array · partial';
		}
		if (input.size === 0) return '[]';
		if (input.size === undefined) return 'Array';
		return `Array(${input.size})`;
	}
	if (input.completeness === 'unavailable') return REPLAY_PREVIEW.objectUnavailable;
	if (input.completeness === 'partial') return 'Object · partial';
	if (input.size === 0) return '{}';
	return 'Object';
};
