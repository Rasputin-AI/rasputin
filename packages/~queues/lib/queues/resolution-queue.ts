import { Queue } from 'bullmq';
import { QUEUES } from '~core/constants';
import { queueConnection } from '../connection';
import type { ResolutionJobData } from '../job-data';

export const resolutionQueue = new Queue<ResolutionJobData>(QUEUES.Resolution, {
	connection: queueConnection,
	defaultJobOptions: {
		attempts: 3,
		backoff: { type: 'exponential', delay: 2_000 },
		removeOnComplete: true,
		removeOnFail: true,
	},
});
