import { sql } from 'kysely';
import { TABLES } from '~core/constants';
import { isRecordableExecutionKind, parseExecutionKey } from '~core/lib/execution-recording-key';
import type { Environment } from '../../../schemas/schema-primitives';
import type { FunctionMetricsExecutor } from './function-metrics-executor-type';

export const upsertMetricsExecutionTypes = async (
	executor: FunctionMetricsExecutor,
	input: {
		organizationId: string;
		projectId: string;
		environment: Environment;
		keys: readonly string[];
		observedAt: Date;
	},
): Promise<string[]> => {
	if (input.keys.length === 0) return [];

	const uniqueKeys = [...new Set(input.keys)].sort((left, right) => (left < right ? -1 : 1));
	const rows = uniqueKeys.map((executionKey) => {
		const parsed = parseExecutionKey(executionKey);
		if (!parsed || !isRecordableExecutionKind(parsed.kind)) {
			throw new Error('invalid_execution_key');
		}

		return {
			id: crypto.randomUUID(),
			project_id: input.projectId,
			environment: input.environment,
			execution_key: executionKey,
			organization_id: input.organizationId,
			kind: parsed.kind,
			http_method: parsed.http_method,
			route: parsed.route,
			name: parsed.name,
			first_seen_at: input.observedAt,
			last_seen_at: input.observedAt,
		};
	});

	const upserted = await executor
		.insertInto(TABLES.ExecutionType)
		.values(rows)
		.onConflict((conflict) =>
			conflict.columns(['project_id', 'environment', 'execution_key']).doUpdateSet({
				kind: sql`excluded.kind`,
				http_method: sql`excluded.http_method`,
				route: sql`excluded.route`,
				name: sql`excluded.name`,
				first_seen_at: sql`COALESCE(execution_types.first_seen_at, excluded.first_seen_at)`,
				last_seen_at: sql`GREATEST(COALESCE(execution_types.last_seen_at, excluded.last_seen_at), excluded.last_seen_at)`,
			}),
		)
		.returning(['id', 'execution_key'])
		.execute();

	const ids = new Map(upserted.map((row) => [row.execution_key, row.id]));
	return input.keys.map((key) => {
		const id = ids.get(key);
		if (!id) throw new Error('invalid_execution_key');
		return id;
	});
};
