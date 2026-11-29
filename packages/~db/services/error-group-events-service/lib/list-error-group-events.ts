import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import {
	type ErrorGroupEventSchema,
	errorGroupEventSchema,
} from '../../../schemas/error-group-event-schema';

export const listErrorGroupEvents = async (
	errorGroupId: string,
	contextId: string,
): Promise<ErrorGroupEventSchema[]> => {
	const rows = await db
		.selectFrom(TABLES.ErrorGroupEvent)
		.select([
			'id',
			'organization_id',
			'error_group_id',
			'investigation_id',
			'type',
			'payload',
			'created_at',
		])
		.where('error_group_id', '=', errorGroupId)
		.orderBy('created_at', 'desc')
		.execute();

	const events: ErrorGroupEventSchema[] = [];

	for (const row of rows) {
		const parsed = errorGroupEventSchema.safeParse(row);
		if (!parsed.success) {
			logger.warning('Skipped malformed error group event', contextId, {
				eventId: row.id,
				type: row.type,
			});
			continue;
		}

		events.push(parsed.data);
	}

	return events;
};
