import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '~db';
import { EXPIRED_ERROR_GROUP_REF_REAP_LIMIT } from '../constants';

export const reapExpiredErrorGroupRefs = async (
	trx: Kysely<DB>,
	projectId: string,
	now = new Date(),
): Promise<number> => {
	const deleted = await trx
		.deleteFrom(TABLES.ErrorGroupRef)
		.where('project_id', '=', projectId)
		.where('grouping_ref', 'in', (eb) =>
			eb
				.selectFrom(TABLES.ErrorGroupRef)
				.select('grouping_ref')
				.where('project_id', '=', projectId)
				.where('expires_at', '<=', now)
				.orderBy('expires_at')
				.limit(EXPIRED_ERROR_GROUP_REF_REAP_LIMIT),
		)
		.returning('grouping_ref')
		.execute();

	return deleted.length;
};
