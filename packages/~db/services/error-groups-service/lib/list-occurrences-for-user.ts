import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';

const DEFAULT_LIMIT = 50;

export const listOccurrencesForUser = async (input: {
	userId: string;
	errorGroupId: string;
	environment: Environment;
	limit?: number;
	offset?: number;
}) => {
	const limit = input.limit ?? DEFAULT_LIMIT;
	const offset = input.offset ?? 0;

	const rows = await db
		.selectFrom(TABLES.Occurrence)
		.leftJoin(
			TABLES.OccurrenceRuntimeState,
			'occurrence_runtime_states.occurrence_id',
			'occurrences.id',
		)
		.select([
			'occurrences.id',
			'occurrences.occurred_at as occurredAt',
			'occurrences.release',
			'occurrences.environment',
			'occurrences.origin',
			'occurrences.sample_reason as sampleReason',
			'occurrences.request_method as requestMethod',
			'occurrences.request_route as requestRoute',
			'occurrences.request_status as requestStatus',
			'occurrence_runtime_states.occurrence_id as runtimeStateOccurrenceId',
		])
		.where('occurrences.error_group_id', '=', input.errorGroupId)
		.where('occurrences.environment', '=', input.environment)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'occurrences.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.orderBy('occurrences.occurred_at', 'desc')
		.orderBy('occurrences.id', 'desc')
		.limit(limit + 1)
		.offset(offset)
		.execute();

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	return {
		occurrences: page.map((row) => ({
			id: row.id,
			occurredAt: row.occurredAt.toISOString(),
			release: row.release,
			environment: row.environment,
			origin: row.origin,
			sampleReason: row.sampleReason,
			requestMethod: row.requestMethod,
			requestRoute: row.requestRoute,
			requestStatus: row.requestStatus,
			hasRuntimeState: row.runtimeStateOccurrenceId !== null,
		})),
		nextOffset: hasMore ? offset + page.length : null,
	};
};
