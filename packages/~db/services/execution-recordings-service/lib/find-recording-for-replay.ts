import type { Kysely } from 'kysely';
import { TABLES } from '~core/constants';
import type { DB } from '../../..';

export const findRecordingForReplay = async (
	executor: Kysely<DB>,
	input: {
		recordingId: string;
		projectId: string;
		organizationId: string;
	},
) =>
	executor
		.selectFrom(TABLES.ExecutionRecording)
		.select(['project_id', 'organization_id', 'release', 'state'])
		.where('id', '=', input.recordingId)
		.where('project_id', '=', input.projectId)
		.where('organization_id', '=', input.organizationId)
		.executeTakeFirst();
