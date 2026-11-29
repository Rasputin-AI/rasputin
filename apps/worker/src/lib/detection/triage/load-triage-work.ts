import { logger } from '~core/logger';
import { findUntriagedGroups } from './find-untriaged-groups';
import { sampleOccurrenceForGroup } from './sample-occurrence';
import type { TriageWorkItem } from './triage-types';

export const loadTriageWork = async (
	errorGroupId: string,
	contextId: string,
): Promise<TriageWorkItem[]> => {
	logger.debug('Loading triage work', contextId, { errorGroupId });
	const untriaged = await findUntriagedGroups(errorGroupId, contextId);

	const work = await Promise.all(
		untriaged.map(async (group) => {
			const sample = await sampleOccurrenceForGroup(group.id, contextId);
			return { ...group, sample };
		}),
	);

	logger.debug('Loaded triage work', contextId, { workCount: work.length });
	return work;
};
