type ReplayValueProvenance = {
	origin?: 'captured' | 'unavailable';
	completeness?: 'exact' | 'partial' | 'unavailable';
};

export const replayValueProvenanceLabel = (value: ReplayValueProvenance): string | null => {
	if (value.origin === 'unavailable' || value.completeness === 'unavailable') return 'unavailable';
	if (value.origin === 'captured' && value.completeness === 'partial') return 'partially captured';
	if (value.origin === 'captured') return 'captured';
	return null;
};

export const replayValueVerified = (value: ReplayValueProvenance): boolean => {
	return value.origin === 'captured' && value.completeness === 'exact';
};
