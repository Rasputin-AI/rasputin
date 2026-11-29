import { OCCURRENCE_EXEMPLAR_CAP } from '~core/constants';
import type { OccurrenceSampleReason } from '~db/schemas';

type DecideSampleInput = {
	liveExemplars: number;
	releaseSeen: boolean;
	environmentSeen: boolean;
};

type SampleDecision =
	| { store: true; reason: OccurrenceSampleReason }
	| { store: false; reason: null };

export const decideSample = (input: DecideSampleInput): SampleDecision => {
	if (input.liveExemplars < OCCURRENCE_EXEMPLAR_CAP) {
		return { store: true, reason: 'first_n' };
	}

	if (!input.releaseSeen || !input.environmentSeen) {
		return { store: true, reason: 'dimension_change' };
	}

	return { store: false, reason: null };
};
