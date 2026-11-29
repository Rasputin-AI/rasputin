import { DelayedError, Worker } from 'bullmq';
import { QUEUES, SANDBOX_CLEANUP_SETTLEMENT_RETRY_MS } from '~core/constants';
import { logger } from '~core/logger';
import { queueWorkerConnection, type SandboxCleanupJobData } from '~queues';
import { runJobWithRasputinScope } from '../run-job-with-rasputin-scope';
import { processSandboxCleanupJob } from '../sandbox-cleanup/process-sandbox-cleanup-job';
import { toLogError } from '../to-log-error';

export const sandboxCleanupWorker = new Worker<SandboxCleanupJobData>(
	QUEUES.SandboxCleanup,
	async (job, token) => {
		const contextId = logger.createContext();
		logger.info('Sandbox cleanup job received', contextId, {
			jobId: job.id,
			name: job.name,
			data: job.data,
		});

		const result = await runJobWithRasputinScope(
			job.name,
			() => processSandboxCleanupJob(job.data.machineId, contextId),
			'job',
		);

		if (result === 'incomplete') {
			await job.moveToDelayed(Date.now() + SANDBOX_CLEANUP_SETTLEMENT_RETRY_MS, token);
			throw new DelayedError();
		}
	},
	{ connection: queueWorkerConnection, concurrency: 8 },
);

sandboxCleanupWorker.on('failed', (job, err) => {
	logger.error('Sandbox cleanup job failed', undefined, {
		jobId: job?.id,
		name: job?.name,
		error: toLogError(err),
	});
});
