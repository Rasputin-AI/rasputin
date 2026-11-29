import { TABLES } from '~core/constants';
import { db } from '~db';

export const hasProductionOccurrence = async (
	errorGroupId: string,
	since?: Date | null,
): Promise<boolean> => {
	let query = db
		.selectFrom(TABLES.Occurrence)
		.select('id')
		.where('error_group_id', '=', errorGroupId)
		.where('environment', '=', 'production');

	if (since) query = query.where('occurred_at', '>=', since);

	const row = await query.limit(1).executeTakeFirst();
	return Boolean(row);
};
