import { logger } from '~core/logger';
import type { TriageWorkItem } from './triage-types';
import type { TriageModelInput } from './triage-verdict-types';

export const buildTriageModelInputs = (
	work: TriageWorkItem[],
	contextId: string,
): TriageModelInput[] => {
	logger.debug('Building triage model inputs', contextId, { workCount: work.length });

	const inputs = work.map((group) => ({
		group_id: group.id,
		message: group.message,
		culprit: group.culprit,
		top_frames: group.sample?.top_frames ?? [],
		request_route: group.sample?.request_route ?? null,
	}));

	logger.debug('Built triage model inputs', contextId, { inputCount: inputs.length });

	return inputs;
};
