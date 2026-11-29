import { QUEUE_JOBS } from '~core/constants';
import { addJob } from '../add-job';
import type { ErrorGroupJobData } from '../job-data';
import { detectionQueue } from '../queues/detection-queue';

const TRIAGE_DEBOUNCE_MS = 5_000;

export const enqueueTriageErrorGroup = async (
	errorGroupId: string,
	projectId: string,
): Promise<void> => {
	await addJob(
		detectionQueue,
		QUEUE_JOBS.TriageErrorGroup,
		{ errorGroupId } satisfies ErrorGroupJobData,
		{
			delay: TRIAGE_DEBOUNCE_MS,
			// One job per project so a scanner burst is one LLM call with wave context.
			deduplication: {
				id: `${QUEUE_JOBS.TriageErrorGroup}#${projectId}`,
				ttl: TRIAGE_DEBOUNCE_MS,
			},
		},
	);
};

export const enqueueAlertValidGroup = async (errorGroupId: string): Promise<void> => {
	await addJob(
		detectionQueue,
		QUEUE_JOBS.AlertValidGroup,
		{ errorGroupId } satisfies ErrorGroupJobData,
		{ jobId: `${QUEUE_JOBS.AlertValidGroup}#${errorGroupId}` },
	);
};

export const enqueueAlertRegression = async (errorGroupId: string): Promise<void> => {
	await addJob(
		detectionQueue,
		QUEUE_JOBS.AlertRegression,
		{ errorGroupId } satisfies ErrorGroupJobData,
		{ jobId: `${QUEUE_JOBS.AlertRegression}#${errorGroupId}` },
	);
};
