import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { ParsedExecutionKey } from '~core/lib/execution-recording-key';
import type { DB } from '../../..';
import { isUniqueViolation } from '../../../helpers';
import type { Environment } from '../../../schemas/schema-primitives';

export const ensureExecutionType = async (
	executor: Kysely<DB>,
	input: {
		projectId: string;
		organizationId: string;
		environment: Environment;
		executionKey: string;
		parsed: ParsedExecutionKey;
	},
): Promise<string> => {
	const existing = await executor
		.selectFrom(TABLES.ExecutionType)
		.select('id')
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.where('environment', '=', input.environment)
		.where('execution_key', '=', input.executionKey)
		.executeTakeFirst();
	if (existing) return existing.id;

	try {
		const inserted = await executor
			.insertInto(TABLES.ExecutionType)
			.values({
				project_id: input.projectId,
				environment: input.environment,
				execution_key: input.executionKey,
				organization_id: input.organizationId,
				kind: input.parsed.kind,
				http_method: input.parsed.http_method,
				route: input.parsed.route,
				name: input.parsed.name,
				first_seen_at: null,
				last_seen_at: null,
			})
			.returning('id')
			.executeTakeFirstOrThrow();

		return inserted.id;
	} catch (error) {
		if (!isUniqueViolation(error)) throw error;

		const raced = await executor
			.selectFrom(TABLES.ExecutionType)
			.select('id')
			.where('project_id', '=', input.projectId)
			.where('organization_id', '=', input.organizationId)
			.where('environment', '=', input.environment)
			.where('execution_key', '=', input.executionKey)
			.executeTakeFirst();

		if (!raced) throw error;
		return raced.id;
	}
};
