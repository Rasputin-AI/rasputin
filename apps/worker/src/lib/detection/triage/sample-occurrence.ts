import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import type { StackFrame } from '~db/schemas';
import { formatTopFrames } from './format-top-frames';
import type { GroupOccurrenceSample } from './triage-types';

export const sampleOccurrenceForGroup = async (
	errorGroupId: string,
	contextId: string,
): Promise<GroupOccurrenceSample | null> => {
	logger.debug('Sampling occurrence for group', contextId, { errorGroupId });

	const row = await db
		.selectFrom(TABLES.Occurrence)
		.select(['stack_frames', 'request_route'])
		.where('error_group_id', '=', errorGroupId)
		.orderBy('occurred_at', 'desc')
		.limit(1)
		.executeTakeFirst();

	logger.debug('Sampled occurrence', contextId, { errorGroupId, occurrence: row });

	if (!row) return null;

	return {
		top_frames: formatTopFrames(row.stack_frames as StackFrame[]),
		request_route: row.request_route,
	};
};
