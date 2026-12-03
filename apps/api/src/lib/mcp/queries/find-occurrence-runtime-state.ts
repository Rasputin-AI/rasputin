import { TABLES } from '~core/constants';
import { db } from '~db';
import {
	type RuntimeExecutionState,
	runtimeExecutionStateSchema,
} from '~db/schemas/occurrence-runtime-state-schema';

type OccurrenceRuntimeState = {
	occurrenceId: string;
	projectId: string;
	origin: 'server' | 'client';
	runtimeState: RuntimeExecutionState | null;
};

export const findOccurrenceRuntimeState = async (input: {
	userId: string;
	errorGroupId: string;
	occurrenceId: string;
}): Promise<OccurrenceRuntimeState | null> => {
	const row = await db
		.selectFrom(TABLES.Occurrence)
		.leftJoin(
			TABLES.OccurrenceRuntimeState,
			'occurrence_runtime_states.occurrence_id',
			'occurrences.id',
		)
		.select([
			'occurrences.id',
			'occurrences.project_id as projectId',
			'occurrences.origin',
			'occurrence_runtime_states.state as runtimeState',
		])
		.where('occurrences.id', '=', input.occurrenceId)
		.where('occurrences.error_group_id', '=', input.errorGroupId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'occurrences.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();

	if (!row) return null;

	const parsed = row.runtimeState ? runtimeExecutionStateSchema.safeParse(row.runtimeState) : null;

	return {
		occurrenceId: row.id,
		projectId: row.projectId,
		origin: row.origin,
		runtimeState: parsed?.success ? parsed.data : null,
	};
};
