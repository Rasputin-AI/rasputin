import { Worker } from 'bullmq';
import { QUEUES } from '~core/constants';
import { logger } from '~core/logger';
import {
	type InvestigationJobData,
	type InvestigationResultJobData,
	queueWorkerConnection,
	type RecoverStaleInvestigationJobData,
} from '~queues';
import { processInvestigationJob } from '../investigation/process-investigation-job';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { toLogError } from '../to-log-error';

export const investigationWorker = new Worker<
	InvestigationJobData | InvestigationResultJobData | RecoverStaleInvestigationJobData
>(
	QUEUES.Investigation,
	async (job) => {
		const contextId = logger.createContext();
		logger.info('Investigation job received', contextId, {
			jobId: job.id,
			name: job.name,
			data: job.data,
		});

		await runJobWithRasputinScope(
			job.name,
			() => processInvestigationJob(job.name, job.data, contextId),
			'job',
		);
	},
	{ connection: queueWorkerConnection, concurrency: 12, lockDuration: 120_000 },
);

investigationWorker.on('failed', (job, err) => {
	logger.error('Investigation job failed', undefined, {
		jobId: job?.id,
		name: job?.name,
		error: toLogError(err),
	});
});
