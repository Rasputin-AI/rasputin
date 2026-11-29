import { type Kysely, sql } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { toVectorSql } from './to-vector-literal';

export type ErrorGroupCandidate = {
	errorGroupId: string;
	description: string;
	distance: number;
};

export const findErrorGroupCandidates = async (
	executor: Kysely<DB>,
	projectId: string,
	embedding: number[],
	k: number,
): Promise<ErrorGroupCandidate[]> => {
	if (k < 1) return [];
	const distance = sql<number>`(embedding <=> ${toVectorSql(embedding)})`;
	const rows = await executor
		.selectFrom(TABLES.ErrorGroupSearchDoc)
		.select(['error_group_id', 'description', distance.as('distance')])
		.where('project_id', '=', projectId)
		.orderBy(distance)
		.limit(k)
		.execute();

	return rows.map((row) => ({
		errorGroupId: row.error_group_id,
		description: row.description,
		distance: row.distance,
	}));
};
