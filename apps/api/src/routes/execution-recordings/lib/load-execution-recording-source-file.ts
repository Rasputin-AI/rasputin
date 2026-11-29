import { loadProjectReplaySourceFile } from '@/lib/load-project-replay-source-file';
import type { ErrorGroupSourceFileSchema } from '~core/data-types';
import { loadExecutionRecordingReplayContext } from './load-execution-recording-replay-context';

export const loadExecutionRecordingSourceFile = async (input: {
	recordingId: string;
	projectId: string;
	organizationId: string;
	path: string;
	packageName?: string;
	contextId: string;
}): Promise<ErrorGroupSourceFileSchema | null> => {
	const recording = await loadExecutionRecordingReplayContext(input);
	if (!recording) return null;

	return loadProjectReplaySourceFile({
		projectId: recording.projectId,
		organizationId: recording.organizationId,
		release: recording.release,
		path: input.path,
		packageName: input.packageName,
		contextId: input.contextId,
	});
};
