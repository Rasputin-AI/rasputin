import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';
import type { Environment } from '../../../schemas';

export const listRecordingSummariesForType = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		organizationId: string;
		environment: Environment;
		executionKey: string;
		limit: number;
		cursor?: { createdAt: Date; id: string } | null;
	},
) => {
	let query = executor
		.selectFrom(TABLES.ExecutionRecording)
		.select([
			'id',
			'outcome',
			'created_at',
			'kind',
			'request_method',
			'request_status',
			'duration_ms',
			'release',
		])
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey);

	if (input.cursor) {
		const { createdAt, id } = input.cursor;
		query = query.where((eb) =>
			eb.or([
				eb('created_at', '<', createdAt),
				eb.and([eb('created_at', '=', createdAt), eb('id', '<', id)]),
			]),
		);
	}

	return query.orderBy('created_at', 'desc').orderBy('id', 'desc').limit(input.limit).execute();
};
