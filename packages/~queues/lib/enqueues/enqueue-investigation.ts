import { QUEUE_JOBS } from '~core/constants';
import { addJob } from '../add-job';
import type {
	InvestigationJobData,
	InvestigationResultJobData,
	RecoverStaleInvestigationJobData,
} from '../job-data';
import { investigationQueue } from '../queues/investigation-queue';

export const enqueueRunInvestigation = async (investigationId: string): Promise<void> => {
	await addJob(
		investigationQueue,
		QUEUE_JOBS.RunInvestigation,
		{ investigationId } satisfies InvestigationJobData,
		{
			jobId: `${QUEUE_JOBS.RunInvestigation}#${investigationId}`,
			attempts: 3,
			backoff: { type: 'exponential', delay: 2_000 },
		},
	);
};

export const enqueueRecoverStaleInvestigation = async (
	investigationId: string,
	claimGeneration: number,
	delayMs: number,
): Promise<void> => {
	await addJob(
		investigationQueue,
		QUEUE_JOBS.RecoverStaleInvestigation,
		{ investigationId, claimGeneration } satisfies RecoverStaleInvestigationJobData,
		{
			jobId: `${QUEUE_JOBS.RecoverStaleInvestigation}#${investigationId}#${claimGeneration}`,
			delay: delayMs,
		},
	);
};

export const enqueueInvestigationResult = async (conversationId: string): Promise<void> => {
	await addJob(
		investigationQueue,
		QUEUE_JOBS.AlertInvestigationResult,
		{ conversationId } satisfies InvestigationResultJobData,
		{
			jobId: `${QUEUE_JOBS.AlertInvestigationResult}#${conversationId}`,
			attempts: 5,
			backoff: { type: 'exponential', delay: 5_000 },
			removeOnComplete: { age: 7 * 24 * 60 * 60 },
			removeOnFail: false,
		},
	);
};
