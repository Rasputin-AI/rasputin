import { Worker } from 'bullmq';
import { QUEUES } from '~core/constants';
import { logger } from '~core/logger';
import { type ErrorGroupJobData, queueWorkerConnection } from '~queues';
import { processDetectionJob } from '../detection/process-detection-job';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const detectionWorker = new Worker<ErrorGroupJobData>(
	QUEUES.Detection,
	async (job) => {
		const contextId = logger.createContext();
		logger.info('Detection job received', contextId, {
			jobId: job.id,
			name: job.name,
			data: job.data,
		});

		await runJobWithRasputinScope(
			job.name,
			() => processDetectionJob(job.name, job.data, contextId),
			'job',
		);
	},
	{ connection: queueWorkerConnection, concurrency: 50 },
);

detectionWorker.on('failed', (job, err) => {
	logger.error('Detection job failed', undefined, {
		jobId: job?.id,
		name: job?.name,
		error: toLogError(err),
	});
});
