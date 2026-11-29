import { Worker } from 'bullmq';
import { QUEUES } from '~core/constants';
import { logger } from '~core/logger';
import { type ExpireExecutionRecordingSessionJobData, queueWorkerConnection } from '~queues';
import { expireExecutionRecordingSession } from '../retention/expire-execution-recording-session';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const executionRecordingWorker = new Worker<ExpireExecutionRecordingSessionJobData>(
	QUEUES.ExecutionRecording,
	async (job) => {
		const contextId = logger.createContext();
		logger.info('Execution recording job received', contextId, {
			jobId: job.id,
			name: job.name,
			data: job.data,
		});

		await runJobWithRasputinScope(
			job.name,
			() => expireExecutionRecordingSession(job.data.sessionId),
			'job',
		);
	},
	{ connection: queueWorkerConnection, concurrency: 8 },
);

executionRecordingWorker.on('failed', (job, err) => {
	logger.error('Execution recording job failed', undefined, {
		jobId: job?.id,
		name: job?.name,
		error: toLogError(err),
	});
});
