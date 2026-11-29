import { QUEUE_JOBS } from '~core/constants';
import type {
	InvestigationJobData,
	InvestigationResultJobData,
	RecoverStaleInvestigationJobData,
} from '~queues';
import { alertInvestigationResult } from '../notifications/alert-investigation-result';
import { recoverStaleInvestigation } from './recover-stale-investigation';
import { runInvestigationJob } from './run-investigation-job';

export const processInvestigationJob = async (
	name: string,
	data: InvestigationJobData | InvestigationResultJobData | RecoverStaleInvestigationJobData,
	contextId: string,
): Promise<void> => {
	if (name === QUEUE_JOBS.AlertInvestigationResult && 'conversationId' in data) {
		await alertInvestigationResult(data.conversationId, contextId);
		return;
	}

	if (name === QUEUE_JOBS.RecoverStaleInvestigation && 'claimGeneration' in data) {
		await recoverStaleInvestigation(data.investigationId, data.claimGeneration, contextId);
		return;
	}

	if (name === QUEUE_JOBS.RunInvestigation && 'investigationId' in data) {
		await runInvestigationJob(data.investigationId, contextId);
		return;
	}

	throw new Error(`Unknown investigation job: ${name}`);
};
