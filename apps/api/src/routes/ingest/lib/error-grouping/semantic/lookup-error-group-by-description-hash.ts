import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';

export const lookupErrorGroupByDescriptionHash = async (
	executor: Kysely<DB>,
	projectId: string,
	descriptionHash: string,
): Promise<string | null> => {
	const row = await executor
		.selectFrom(TABLES.ErrorGroupSearchDoc)
		.select('error_group_id')
		.where('project_id', '=', projectId)
		.where('description_hash', '=', descriptionHash)
		.executeTakeFirst();
	return row?.error_group_id ?? null;
};
