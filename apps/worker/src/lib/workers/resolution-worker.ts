import { Worker } from 'bullmq';
import { QUEUES } from '~core/constants';
import { logger } from '~core/logger';
import { queueWorkerConnection, type ResolutionJobData } from '~queues';
import { processResolutionJob } from '../resolution/process-resolution-job';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const resolutionWorker = new Worker<ResolutionJobData>(
	QUEUES.Resolution,
	async (job) => {
		const contextId = logger.createContext();
		logger.info('Resolution job received', contextId, {
			jobId: job.id,
			name: job.name,
			data: job.data,
		});

		await runJobWithRasputinScope(
			job.name,
			() => processResolutionJob(job.name, job.data, contextId),
			'job',
		);
	},
	{ connection: queueWorkerConnection, concurrency: 8 },
);

resolutionWorker.on('failed', (job, err) => {
	logger.error('Resolution job failed', undefined, {
		jobId: job?.id,
		name: job?.name,
		error: toLogError(err),
	});
});
