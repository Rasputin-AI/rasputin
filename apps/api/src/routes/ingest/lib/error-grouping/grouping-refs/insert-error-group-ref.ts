import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { groupingRefExpiry } from './grouping-ref-ttl';

export const insertErrorGroupRef = async (
	executor: Kysely<DB>,
	input: {
		groupingRef: string;
		errorGroupId: string;
		projectId: string;
		now?: Date;
	},
): Promise<string> => {
	const now = input.now ?? new Date();
	await executor
		.deleteFrom(TABLES.ErrorGroupRef)
		.where('project_id', '=', input.projectId)
		.where('grouping_ref', '=', input.groupingRef)
		.where('expires_at', '<=', now)
		.execute();

	const expiresAt = groupingRefExpiry(now);
	const inserted = await executor
		.insertInto(TABLES.ErrorGroupRef)
		.values({
			grouping_ref: input.groupingRef,
			error_group_id: input.errorGroupId,
			project_id: input.projectId,
			expires_at: expiresAt,
		})
		.onConflict((oc) => oc.columns(['project_id', 'grouping_ref']).doNothing())
		.returning(['error_group_id'])
		.executeTakeFirst();

	if (inserted) return inserted.error_group_id;

	const existing = await executor
		.selectFrom(TABLES.ErrorGroupRef)
		.select(['error_group_id'])
		.where('project_id', '=', input.projectId)
		.where('grouping_ref', '=', input.groupingRef)
		.executeTakeFirstOrThrow();

	return existing.error_group_id;
};
