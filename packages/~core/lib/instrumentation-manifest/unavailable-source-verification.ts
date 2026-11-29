import type { SourceVerification } from '../../data-types';

export const unavailableSourceVerification = (): SourceVerification => ({
	status: 'unavailable',
	verified: 0,
	unresolved: [],
});
