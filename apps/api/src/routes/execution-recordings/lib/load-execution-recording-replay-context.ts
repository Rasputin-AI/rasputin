import { db } from '~db';
import { type RuntimeExecutionState, runtimeExecutionStateSchema } from '~db/schemas';
import { ExecutionRecordings } from '~db/services';

export type ExecutionRecordingReplayContext = {
	projectId: string;
	organizationId: string;
	origin: 'server';
	release: string;
	runtimeState: RuntimeExecutionState | null;
};

export const loadExecutionRecordingReplayContext = async (input: {
	recordingId: string;
	projectId: string;
	organizationId: string;
}): Promise<ExecutionRecordingReplayContext | null> => {
	const row = await ExecutionRecordings.findForReplay(db, input);
	if (!row) return null;

	const release = row.release.trim();
	if (!release) return null;

	const parsed = runtimeExecutionStateSchema.safeParse(row.state);
	return {
		projectId: row.project_id,
		organizationId: row.organization_id,
		origin: 'server',
		release,
		runtimeState: parsed.success ? parsed.data : null,
	};
};
