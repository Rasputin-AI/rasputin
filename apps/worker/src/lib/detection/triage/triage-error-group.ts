import { sanitizeErrorGroupHeadline } from '~core/lib';
import { logger } from '~core/logger';
import { db } from '~db/client';
import { Slack } from '~integrations/server';
import { enqueueAlertValidGroup, enqueueTriageErrorGroup } from '~queues';
import { TRIAGE_BATCH_LIMIT } from '../config/detection-config';
import { hasProductionOccurrence } from '../has-production-occurrence';
import { applyVerdict } from './apply-verdict';
import { loadTriageWork } from './load-triage-work';
import { runTriage } from './run-triage';

export const triageErrorGroup = async (
	errorGroupId: string,
	contextId: string,
	now = new Date(),
): Promise<void> => {
	const work = await loadTriageWork(errorGroupId, contextId);
	if (work.length === 0) return;

	logger.debug('Running triage for project batch', contextId, {
		errorGroupId,
		projectId: work[0]?.project_id,
		workCount: work.length,
	});

	const verdicts = await runTriage(work, contextId);

	for (const verdict of verdicts) {
		const organizationId = await db.transaction().execute(async (trx) => {
			return await applyVerdict(trx, verdict, now, contextId);
		});

		if (verdict.classification === 'noise') {
			void Slack.sendNoiseAlert(
				{
					organizationId,
					errorGroupId: verdict.group_id,
					headline: sanitizeErrorGroupHeadline(verdict.headline),
				},
				contextId,
			);
			continue;
		}

		if (await hasProductionOccurrence(verdict.group_id)) {
			await enqueueAlertValidGroup(verdict.group_id);
		}
	}

	const triagedIds = new Set(verdicts.map((verdict) => verdict.group_id));
	const missing = work.filter((item) => !triagedIds.has(item.id)).length;
	if (missing > 0) {
		throw new Error(`Triage omitted ${missing} of ${work.length} groups`);
	}

	const seed = work[0];
	if (work.length === TRIAGE_BATCH_LIMIT && seed) {
		await enqueueTriageErrorGroup(seed.id, seed.project_id);
	}
};
