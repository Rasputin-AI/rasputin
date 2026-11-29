import { QUEUE_JOBS } from '~core/constants';
import { addJob } from '../add-job';
import type { ExpireExecutionRecordingSessionJobData } from '../job-data';
import { executionRecordingQueue } from '../queues/execution-recording-queue';

export const enqueueExpireExecutionRecordingSession = async (
	sessionId: string,
	delayMs: number,
): Promise<void> => {
	await addJob(
		executionRecordingQueue,
		QUEUE_JOBS.ExpireExecutionRecordingSession,
		{ sessionId } satisfies ExpireExecutionRecordingSessionJobData,
		{
			jobId: `${QUEUE_JOBS.ExpireExecutionRecordingSession}#${sessionId}`,
			delay: Math.max(0, delayMs),
		},
	);
};
