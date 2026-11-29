import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { groupingDescriptionHash } from './grouping-description-hash';
import { toVectorSql } from './to-vector-literal';

type SearchDocInput = {
	errorGroupId: string;
	projectId: string;
	description: string;
	embedding: number[];
};

const searchDocRow = (input: SearchDocInput) => ({
	error_group_id: input.errorGroupId,
	project_id: input.projectId,
	description: input.description,
	description_hash: groupingDescriptionHash(input.description),
	embedding: toVectorSql(input.embedding),
});

export const upsertErrorGroupSearchDoc = async (
	trx: Kysely<DB>,
	input: SearchDocInput,
): Promise<void> => {
	const row = searchDocRow(input);
	await trx
		.insertInto(TABLES.ErrorGroupSearchDoc)
		.values(row)
		.onConflict((oc) =>
			oc.column('error_group_id').doUpdateSet({
				description: row.description,
				description_hash: row.description_hash,
				embedding: row.embedding,
				updated_at: new Date(),
			}),
		)
		.execute();
};
