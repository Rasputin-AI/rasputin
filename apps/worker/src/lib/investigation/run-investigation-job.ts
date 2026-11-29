import { logger } from '~core/logger';
import { OrganizationUsage } from '~db/services';
import { enqueueRecoverStaleInvestigation } from '~queues';
import { INVESTIGATION_STALE_MINUTES } from '../detection/config/detection-config';
import { toLogError } from '../to-log-error';
import { abandonUnstartedInvestigation } from './abandon-unstarted-investigation';
import { claimInvestigation } from './claim-investigation';
import { failInvestigation } from './fail-investigation';
import { investigationHasStartedBillableWork } from './investigation-has-started-billable-work';
import { MissingGithubCommitError } from './missing-github-commit-error';
import { runLiveInvestigation } from './run-live-investigation';

export const runInvestigationJob = async (
	investigationId: string,
	contextId: string,
): Promise<void> => {
	const investigation = await claimInvestigation(investigationId);
	if (!investigation) return;

	const started = await investigationHasStartedBillableWork(investigation.id);
	if (!started) {
		const gate = await OrganizationUsage.assertCanStartAiWork(
			investigation.organization_id,
			contextId,
		);

		if (!gate.ok) {
			await abandonUnstartedInvestigation(
				investigation.id,
				investigation.claim_generation,
				contextId,
			);

			return;
		}
	}

	await enqueueRecoverStaleInvestigation(
		investigation.id,
		investigation.claim_generation,
		INVESTIGATION_STALE_MINUTES * 60 * 1000,
	);

	try {
		await runLiveInvestigation(investigation.id, contextId, investigation.claim_generation);
	} catch (error) {
		if (error instanceof MissingGithubCommitError) {
			logger.info('Release commit is not on GitHub', contextId, { investigationId });

			await failInvestigation(
				investigation.id,
				error.message,
				contextId,
				investigation.claim_generation,
			);

			return;
		}

		// Setup may be retried. An uncertain handoff must never mark a still-running Boxd turn failed.
		logger.error('Investigation launch failed', contextId, {
			investigationId,
			error: toLogError(error),
		});

		throw error;
	}
};
