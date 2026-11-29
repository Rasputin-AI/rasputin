import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { groupingRefExpiry, shouldRewriteGroupingRefExpiry } from './grouping-ref-ttl';

export const lookupErrorGroupRef = async (
	executor: Kysely<DB>,
	projectId: string,
	groupingRef: string,
	now = new Date(),
): Promise<string | null> => {
	const row = await executor
		.selectFrom(TABLES.ErrorGroupRef)
		.select(['error_group_id', 'expires_at'])
		.where('project_id', '=', projectId)
		.where('grouping_ref', '=', groupingRef)
		.where('expires_at', '>', now)
		.executeTakeFirst();

	if (!row) return null;

	if (shouldRewriteGroupingRefExpiry(row.expires_at, now)) {
		await executor
			.updateTable(TABLES.ErrorGroupRef)
			.set({ expires_at: groupingRefExpiry(now) })
			.where('grouping_ref', '=', groupingRef)
			.where('project_id', '=', projectId)
			.execute();
	}

	return row.error_group_id;
};
