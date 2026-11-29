import { QUEUE_JOBS, RETRY_RELEASE_SOURCE_MAPPING_DELAYS_MS } from '~core/constants';
import { addJob } from '../add-job';
import type { DeployJobData, RetryReleaseSourceMappingJobData } from '../job-data';
import { resolutionQueue } from '../queues/resolution-queue';

export const enqueueAlertDeployDetected = async (deployId: string): Promise<void> => {
	await addJob(
		resolutionQueue,
		QUEUE_JOBS.AlertDeployDetected,
		{ deployId } satisfies DeployJobData,
		{ jobId: `${QUEUE_JOBS.AlertDeployDetected}#${deployId}` },
	);
};

export const enqueueResolutionForCreatedDeploy = async (deployId: string): Promise<void> => {
	await addJob(
		resolutionQueue,
		QUEUE_JOBS.CheckDeployContainment,
		{ deployId } satisfies DeployJobData,
		{ jobId: `${QUEUE_JOBS.CheckDeployContainment}#${deployId}` },
	);
};

export const enqueueRetryReleaseSourceMapping = async (
	data: RetryReleaseSourceMappingJobData,
): Promise<void> => {
	const delay = RETRY_RELEASE_SOURCE_MAPPING_DELAYS_MS[data.attempt];
	if (delay === undefined) return;

	await addJob(resolutionQueue, QUEUE_JOBS.RetryReleaseSourceMapping, data, {
		jobId: `${QUEUE_JOBS.RetryReleaseSourceMapping}#${data.kind}#${data.projectId}#${data.release}#${data.attempt}`,
		delay,
	});
};
