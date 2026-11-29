import { Queue } from 'bullmq';
import { QUEUES } from '~core/constants';
import { queueConnection } from '../connection';
import type { SandboxCleanupJobData } from '../job-data';

export const sandboxCleanupQueue = new Queue<SandboxCleanupJobData>(QUEUES.SandboxCleanup, {
	connection: queueConnection,
	defaultJobOptions: {
		attempts: 5,
		backoff: { type: 'exponential', delay: 2_000 },
		removeOnComplete: true,
		removeOnFail: false,
	},
});
