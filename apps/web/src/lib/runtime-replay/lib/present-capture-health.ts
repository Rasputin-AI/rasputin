import type { RuntimeExecutionState } from '~db/schemas';

type ReplayHealthState = 'available' | 'partial' | 'unavailable';

export type ReplayHealthFacet = {
	label: string;
	state: ReplayHealthState;
	detail?: string;
	technical?: string;
};

export type ReplayCaptureHealth = {
	detailsUnavailable: boolean;
	loading: boolean;
	recording: ReplayHealthFacet[];
	source: ReplayHealthFacet;
};

export type ReplaySourceHealthInput = {
	ready: boolean;
	reason: string | null;
};

export const replayHealthWord = (state: ReplayHealthState): string => {
	if (state === 'available') return 'Available';
	if (state === 'partial') return 'Some missing';
	return 'Unavailable';
};

const functionCallsFacet = (state: RuntimeExecutionState): ReplayHealthFacet => {
	const dropped = state.truncated?.eventsDropped ?? 0;
	const memoryDropped = state.capture?.eventsDropped ?? 0;
	if (state.captureProfile.functionBoundaries === 'none') {
		return {
			label: 'Function calls',
			state: 'unavailable',
			detail: 'No function calls were recorded for this execution.',
			technical: `functionBoundaries:${state.captureProfile.functionBoundaries}`,
		};
	}
	if (dropped > 0 || memoryDropped > 0 || state.captureProfile.functionBoundaries === 'partial') {
		return {
			label: 'Function calls',
			state: 'partial',
			detail: 'Some function events were dropped. The call tree may be incomplete.',
			technical: dropped > 0 ? `eventsDropped:${dropped}` : 'functionBoundaries:partial',
		};
	}
	return { label: 'Function calls', state: 'available' };
};

const runtimeValuesFacet = (state: RuntimeExecutionState): ReplayHealthFacet => {
	if (state.captureProfile.functionValues === 'none') {
		return {
			label: 'Runtime values',
			state: 'unavailable',
			detail: 'Call arguments and return values were not retained.',
			technical: 'functionValues:none',
		};
	}
	if (
		state.capture?.completeness === 'partial' ||
		state.captureProfile.functionValues === 'selective'
	) {
		return {
			label: 'Runtime values',
			state: 'partial',
			detail:
				state.capture?.reason === 'process_memory_budget'
					? 'Large values were truncated and some values could not be retained at capture time.'
					: 'Some call values were omitted at capture time.',
			technical: state.capture?.reason ?? `functionValues:${state.captureProfile.functionValues}`,
		};
	}
	return { label: 'Runtime values', state: 'available' };
};

const timingsFacet = (state: RuntimeExecutionState): ReplayHealthFacet => {
	const context = state.durationSampling
		? ' Inactive adaptive times each function more often at first, then less often as that function is called more.'
		: '';

	if (state.captureProfile.timings === 'none') {
		return {
			label: 'Call timings',
			state: 'unavailable',
			detail: `No call durations were measured.${context}`,
			technical: 'timings:none',
		};
	}

	if (state.captureProfile.timings === 'partial') {
		return {
			label: 'Call timings',
			state: 'partial',
			detail: `Some calls have no duration because they were not timed.${context}`,
			technical: 'timings:partial',
		};
	}

	return { label: 'Call timings', state: 'available' };
};

const sourceFacet = (source: ReplaySourceHealthInput): ReplayHealthFacet => {
	if (!source.ready) return { label: 'Source', state: 'available' };
	const reason = source.reason;
	if (!reason) return { label: 'Source', state: 'available' };
	if (reason === 'github_not_configured') {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'Connect a source provider to see the code that ran.',
			technical: reason,
		};
	}
	if (reason === 'release_missing') {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'This recording has no release SHA, so source cannot be mapped.',
			technical: reason,
		};
	}
	if (reason === 'source_github_unavailable' || reason === 'github_transient_error') {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'The connected source provider could not be reached.',
			technical: reason,
		};
	}
	if (reason === 'source_commit_not_found') {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'This Git commit is not in the connected repository.',
			technical: reason,
		};
	}
	if (
		reason === 'source_not_found' ||
		reason === 'file_not_found' ||
		reason === 'cached_miss' ||
		reason === 'not_found' ||
		reason === 'source_ambiguous' ||
		reason === 'source_invalid_mapping'
	) {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'The source file for this release could not be loaded.',
			technical: reason,
		};
	}
	if (reason === 'request_failed') {
		return {
			label: 'Source',
			state: 'unavailable',
			detail: 'The source request failed unexpectedly.',
			technical: reason,
		};
	}
	return { label: 'Source', state: 'available' };
};

export const captureHealthSections = (
	health: ReplayCaptureHealth,
): { title: string; facets: ReplayHealthFacet[] }[] => [
	{ title: 'Recording details', facets: health.recording },
	{ title: 'Source', facets: [health.source] },
];

export const presentCaptureHealth = (input: {
	runtimeState: RuntimeExecutionState;
	source: ReplaySourceHealthInput;
}): ReplayCaptureHealth => {
	const recording = [
		functionCallsFacet(input.runtimeState),
		runtimeValuesFacet(input.runtimeState),
		timingsFacet(input.runtimeState),
	];

	const source = sourceFacet(input.source);
	const loading = !input.source.ready;

	const detailsUnavailable =
		!loading && [...recording, source].some((facet) => facet.state !== 'available');

	return { detailsUnavailable, loading, recording, source };
};
