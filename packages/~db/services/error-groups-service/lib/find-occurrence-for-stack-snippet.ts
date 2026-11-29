import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { FrameResolution, StackFrame } from '../../../schemas';
import type { RuntimeExecutionState } from '../../../schemas/occurrence-runtime-state-schema';

type OccurrenceForStackSnippet = {
	id: string;
	organization_id: string;
	project_id: string;
	error_group_id: string;
	release: string;
	origin: 'server' | 'client';
	resolution: FrameResolution | null;
	stack_frames: StackFrame[];
	runtime_state: RuntimeExecutionState | null;
};

export const findOccurrenceForStackSnippet = async (
	occurrenceId: string,
	errorGroupId: string,
	organizationId: string,
): Promise<OccurrenceForStackSnippet | null> => {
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
			`${TABLES.Occurrence}.resolution`,
			`${TABLES.Occurrence}.stack_frames`,
			`${TABLES.OccurrenceRuntimeState}.state as runtime_state`,
		])
		.where(`${TABLES.Occurrence}.id`, '=', occurrenceId)
		.where(`${TABLES.Occurrence}.error_group_id`, '=', errorGroupId)
		.where(`${TABLES.Occurrence}.organization_id`, '=', organizationId)
		.executeTakeFirst();

	if (!row) return null;

	return {
		...row,
		stack_frames: row.stack_frames as StackFrame[],
		runtime_state: row.runtime_state as RuntimeExecutionState | null,
	};
};
