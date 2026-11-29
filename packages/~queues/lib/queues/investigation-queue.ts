import { Queue } from 'bullmq';
import { QUEUES } from '~core/constants';
import { queueConnection } from '../connection';
import type {
	InvestigationJobData,
	InvestigationResultJobData,
	RecoverStaleInvestigationJobData,
} from '../job-data';

export const investigationQueue = new Queue<
	InvestigationJobData | InvestigationResultJobData | RecoverStaleInvestigationJobData
>(QUEUES.Investigation, {
	connection: queueConnection,
	defaultJobOptions: {
		attempts: 1,
		removeOnComplete: true,
		removeOnFail: true,
	},
});
