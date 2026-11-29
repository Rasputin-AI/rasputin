import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { ErrorGroups } from '~db/services';
import { OpenCodeClient } from '~integrations/server';
import {
	ERROR_GROUP_SILENCE_RESOLUTION_BATCH_LIMIT,
	ERROR_GROUP_SILENCE_RESOLUTION_MS,
} from './silence-resolution-config';

const loadSilentOpenErrorGroupIds = async (cutoff: Date, limit: number): Promise<string[]> => {
	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(`${TABLES.ErrorGroup}.id`)
		.where(`${TABLES.ErrorGroup}.resolution_state`, '=', 'open')
		.where(`${TABLES.ErrorGroup}.classification`, 'is distinct from', 'noise')
		.where(`${TABLES.ErrorGroup}.last_seen_at`, '<', cutoff)
		.where(({ not, exists, selectFrom }) =>
			not(
				exists(
					selectFrom(TABLES.Investigation)
						.select('id')
						.whereRef('investigations.error_group_id', '=', `${TABLES.ErrorGroup}.id`)
						.where('status', 'in', ['pending', 'running']),
				),
			),
		)
		.orderBy(`${TABLES.ErrorGroup}.last_seen_at`, 'asc')
		.limit(limit)
		.execute();

	return rows.map((row) => row.id);
};

export const autoResolveSilentErrorGroups = async (
	contextId: string,
	now = new Date(),
): Promise<number> => {
	const cutoff = new Date(now.getTime() - ERROR_GROUP_SILENCE_RESOLUTION_MS);
	let resolved = 0;

	for (;;) {
		const errorGroupIds = await loadSilentOpenErrorGroupIds(
			cutoff,
			ERROR_GROUP_SILENCE_RESOLUTION_BATCH_LIMIT,
		);

		if (errorGroupIds.length === 0) break;

		const results = await Promise.all(
			errorGroupIds.map(async (errorGroupId) => {
				const result = await ErrorGroups.resolveSilent(errorGroupId, contextId, cutoff, now);
				if (result.status === 'resolved') {
					await OpenCodeClient.cleanupResolvedWorkspaces(contextId, errorGroupId);
				}
				return result;
			}),
		);

		resolved += results.filter((result) => result.status === 'resolved').length;

		if (errorGroupIds.length < ERROR_GROUP_SILENCE_RESOLUTION_BATCH_LIMIT) break;
	}

	if (resolved === 0) {
		logger.debug('No silent error groups to resolve', contextId);
		return 0;
	}

	logger.info('Auto-resolved silent error groups', contextId, { resolved });

	return resolved;
};
