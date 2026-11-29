import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { RuntimeExecutionState } from '../../../schemas/occurrence-runtime-state-schema';

type OccurrenceForRuntimeReplay = {
	id: string;
	organization_id: string;
	project_id: string;
	error_group_id: string;
	release: string;
	origin: 'server' | 'client';
	runtime_state: RuntimeExecutionState | null;
};

export const findOccurrenceForRuntimeReplay = async (
	occurrenceId: string,
	errorGroupId: string,
	organizationId: string,
): Promise<OccurrenceForRuntimeReplay | null> => {
	const row = await db
		.selectFrom(TABLES.Occurrence)
		.leftJoin(
			TABLES.OccurrenceRuntimeState,
			`${TABLES.OccurrenceRuntimeState}.occurrence_id`,
			`${TABLES.Occurrence}.id`,
		)
		.select([
			`${TABLES.Occurrence}.id`,
			`${TABLES.Occurrence}.organization_id`,
			`${TABLES.Occurrence}.project_id`,
			`${TABLES.Occurrence}.error_group_id`,
			`${TABLES.Occurrence}.release`,
			`${TABLES.Occurrence}.origin`,
			`${TABLES.OccurrenceRuntimeState}.state as runtime_state`,
		])
		.where(`${TABLES.Occurrence}.id`, '=', occurrenceId)
		.where(`${TABLES.Occurrence}.error_group_id`, '=', errorGroupId)
		.where(`${TABLES.Occurrence}.organization_id`, '=', organizationId)
		.executeTakeFirst();

	if (!row) return null;

	return {
		...row,
		runtime_state: row.runtime_state as RuntimeExecutionState | null,
	};
};
