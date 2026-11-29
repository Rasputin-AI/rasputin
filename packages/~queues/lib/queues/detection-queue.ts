import { Queue } from 'bullmq';
import { QUEUES } from '~core/constants';
import { queueConnection } from '../connection';
import type { ErrorGroupJobData } from '../job-data';

export const detectionQueue = new Queue<ErrorGroupJobData>(QUEUES.Detection, {
	connection: queueConnection,
	defaultJobOptions: {
		attempts: 3,
		backoff: { type: 'exponential', delay: 2_000 },
		removeOnComplete: true,
		removeOnFail: true,
	},
});
