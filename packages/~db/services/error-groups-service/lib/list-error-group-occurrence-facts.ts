import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { Environment, FrameResolution, StackFrame } from '../../../schemas';

type ErrorGroupOccurrenceFact = {
	id: string;
	environment: Environment;
	release: string;
	resolution: FrameResolution | null;
	occurred_at: Date;
	stack_frames: StackFrame[];
};

export const listErrorGroupOccurrenceFacts = async (
	errorGroupId: string,
	environment: Environment,
): Promise<ErrorGroupOccurrenceFact[]> => {
	const rows = await db
		.selectFrom(TABLES.Occurrence)
		.select(['id', 'environment', 'release', 'resolution', 'occurred_at', 'stack_frames'])
		.where('error_group_id', '=', errorGroupId)
		.where('environment', '=', environment)
		.execute();

	return rows.map((row) => ({
		id: row.id,
		environment: row.environment,
		release: row.release,
		resolution: row.resolution,
		occurred_at: row.occurred_at,
		stack_frames: row.stack_frames as StackFrame[],
	}));
};
