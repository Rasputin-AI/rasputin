import { Queue } from 'bullmq';
import { QUEUES } from '~core/constants';
import { queueConnection } from '../connection';
import type { ExpireExecutionRecordingSessionJobData } from '../job-data';

export const executionRecordingQueue = new Queue<ExpireExecutionRecordingSessionJobData>(
	QUEUES.ExecutionRecording,
	{
		connection: queueConnection,
		defaultJobOptions: {
			attempts: 3,
			backoff: { type: 'exponential', delay: 2_000 },
			removeOnComplete: true,
			removeOnFail: true,
		},
	},
);
