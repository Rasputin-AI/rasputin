import { QUEUE_JOBS } from '~core/constants';
import type { ErrorGroupJobData } from '~queues';
import { alertRegressionGroup } from './regression/alert-regression-group';
import { alertValidGroup } from './triage/alert-valid-group';
import { triageErrorGroup } from './triage/triage-error-group';

export const processDetectionJob = async (
	name: string,
	data: ErrorGroupJobData,
	contextId: string,
): Promise<void> => {
	switch (name) {
		case QUEUE_JOBS.TriageErrorGroup:
			await triageErrorGroup(data.errorGroupId, contextId);
			return;
		case QUEUE_JOBS.AlertValidGroup:
			await alertValidGroup(data.errorGroupId, contextId);
			return;
		case QUEUE_JOBS.AlertRegression:
			await alertRegressionGroup(data.errorGroupId, contextId);
			return;
		default:
			throw new Error(`Unknown detection job: ${name}`);
	}
};
