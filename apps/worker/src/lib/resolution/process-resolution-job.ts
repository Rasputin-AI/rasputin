import { QUEUE_JOBS } from '~core/constants';
import type { ResolutionJobData } from '~queues';
import { alertDeployDetected } from '../notifications/alert-deploy-detected';
import { evaluateContainmentForDeploy } from './evaluate-fix-containment';
import { retryReleaseSourceMapping } from './retry-release-source-mapping';

export const processResolutionJob = async (
	name: string,
	data: ResolutionJobData,
	contextId: string,
): Promise<void> => {
	if (name === QUEUE_JOBS.RetryReleaseSourceMapping && 'kind' in data) {
		await retryReleaseSourceMapping(data, contextId);
		return;
	}
	if (name === QUEUE_JOBS.AlertDeployDetected && 'deployId' in data) {
		await alertDeployDetected(data.deployId, contextId);
		return;
	}
	if (name === QUEUE_JOBS.CheckDeployContainment && 'deployId' in data) {
		await evaluateContainmentForDeploy(data.deployId, contextId);
		return;
	}
	throw new Error(`Unknown resolution job: ${name}`);
};
