import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { EMPTY_ERROR_GROUP_REAP_AFTER_MS, EMPTY_ERROR_GROUP_REAP_LIMIT } from './constants';

export const reapEmptyErrorGroups = async (
	trx: Kysely<DB>,
	projectId: string,
	now = new Date(),
): Promise<number> => {
	const cutoff = new Date(now.getTime() - EMPTY_ERROR_GROUP_REAP_AFTER_MS);
	const deleted = await trx
		.deleteFrom(TABLES.ErrorGroup)
		.where('id', 'in', (eb) =>
			eb
				.selectFrom(TABLES.ErrorGroup)
				.select('id')
				.where('project_id', '=', projectId)
				// Int8 columns compare as strings in the generated Kysely types.
				.where('occurrence_count', '=', '0')
				.where('created_at', '<', cutoff)
				.orderBy('created_at')
				.limit(EMPTY_ERROR_GROUP_REAP_LIMIT),
		)
		.returning('id')
		.execute();

	return deleted.length;
};
