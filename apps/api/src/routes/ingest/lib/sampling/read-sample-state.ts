import { sql, type Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';

export type SampleSnapshot = {
	liveExemplars: number;
	liveReleases: string[];
	liveEnvironments: string[];
};

export const readSampleState = async (
	trx: Transaction<DB>,
	errorGroupId: string,
): Promise<SampleSnapshot> => {
	const row = await trx
		.selectFrom(TABLES.Occurrence)
		.select((eb) => [
			eb.fn.countAll<number>().as('live_exemplars'),
			sql<string[]>`coalesce(array_agg(distinct release), '{}'::text[])`.as('live_releases'),
			sql<string[]>`coalesce(array_agg(distinct environment::text), '{}'::text[])`.as(
				'live_environments',
			),
		])
		.where('error_group_id', '=', errorGroupId)
		.executeTakeFirstOrThrow();

	return {
		liveExemplars: Number(row.live_exemplars),
		liveReleases: row.live_releases,
		liveEnvironments: row.live_environments,
	};
};
