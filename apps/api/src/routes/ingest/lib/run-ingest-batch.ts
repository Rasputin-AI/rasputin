import type { Transaction } from 'kysely';
import { ORGANIZATION_MONTHLY_ERROR_GROUP_LIMIT } from '~core/constants';
import type { IngestEvent, IngestSummary } from '~core/data-types';
import { logger } from '~core/logger';
import type { DB } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { clampFutureOccurredAt, createBatchDeployResolver, parseOccurredAt } from './deploys';
import { createBatchErrorGroupIdBuffer } from './error-grouping/bump-counts/batch-error-group-id-buffer';
import type { SemanticGroupingPlan } from './error-grouping/semantic/assign-semantic-error-groups';
import type { SemanticGroupAssignment } from './error-grouping/semantic/resolve-semantic-error-group';
import { createFingerprint } from './fingerprint/create-fingerprint';
import { createBatchSampleCache } from './sampling/batch-sample-cache';
import { storeSampledOccurrence } from './store-sampled-occurrence';

export type IngestBatchResult = {
	tips: { environment: Environment; release: string; deployId: string }[];
	detection: {
		errorGroupId: string;
		created: boolean;
		environment: Environment;
	}[];
	createdDeploys: Map<string, string>;
	alertDeployIds: string[];
	eventGroupingRefs: (string | null)[];
	summaryGroupingRefs: (string | null)[];
	embeddingInputTokens: number;
	groupingInputTokens: number;
	groupingOutputTokens: number;
	groupingRequestCount: number;
};

export const runIngestBatch = async (
	trx: Transaction<DB>,
	input: {
		organizationId: string;
		projectId: string;
		events: IngestEvent[];
		summaries: IngestSummary[];
		contextId: string;
		groupingPlan: SemanticGroupingPlan;
	},
): Promise<IngestBatchResult> => {
	const { groupingPlan: plan } = input;
	const usage = {
		embeddingInputTokens: plan.embeddingInputTokens,
		groupingInputTokens: plan.groupingInputTokens,
		groupingOutputTokens: plan.groupingOutputTokens,
		groupingRequestCount: plan.groupingRequestCount,
	};

	const tipRows: IngestBatchResult['tips'] = [];
	const createdDeploys = new Map<string, string>(plan.createdDeploys);
	const alertDeployIds = new Set<string>();
	const detectionGroups: IngestBatchResult['detection'] = [];
	const eventGroupingRefs: (string | null)[] = input.events.map(() => null);
	const summaryGroupingRefs: (string | null)[] = input.summaries.map(() => null);
	const errorGroupBuffer = createBatchErrorGroupIdBuffer();
	const sampleCache = createBatchSampleCache();
	const deployResolver = createBatchDeployResolver();

	const noteTip = (isTip: boolean, deployId: string, release: string, environment: Environment) => {
		if (isTip) tipRows.push({ environment, release, deployId });
	};

	const bumpResolved = async (
		assignment: SemanticGroupAssignment,
		release: string,
		environment: Environment,
		occurredAt: Date,
		delta: number,
	) => {
		const {
			deployId,
			isTip,
			created: deployCreated,
			needsAlert,
		} = await deployResolver.resolve(trx, {
			organizationId: input.organizationId,
			projectId: input.projectId,
			release,
			environment,
			at: occurredAt,
			contextId: input.contextId,
		});
		if (deployCreated) createdDeploys.set(deployId, release);
		if (needsAlert) alertDeployIds.add(deployId);

		const group = await errorGroupBuffer.bump(trx, {
			organizationId: input.organizationId,
			projectId: input.projectId,
			errorGroupId: assignment.errorGroupId,
			release,
			environment,
			deployId,
			occurredAt,
			delta,
		});

		if (!group) return null;
		noteTip(isTip, deployId, release, environment);
		return { group, deployId };
	};

	for (let eventIndex = 0; eventIndex < input.events.length; eventIndex++) {
		const event = input.events[eventIndex];
		const assignment = plan.eventAssignments[eventIndex];
		if (event === undefined || assignment === undefined) continue;
		if (!assignment || assignment.legacySummarySkipped || assignment.errorGroupId.length === 0) {
			if (!assignment) {
				logger.warning('Error group monthly limit reached — skipping new group', input.contextId, {
					organizationId: input.organizationId,
					limit: ORGANIZATION_MONTHLY_ERROR_GROUP_LIMIT,
				});
			}
			continue;
		}

		const occurredAt = clampFutureOccurredAt(parseOccurredAt(event.occurred_at));
		const release = event.release.trim();
		const bumped = await bumpResolved(assignment, release, event.environment, occurredAt, 1);
		if (!bumped) continue;

		detectionGroups.push({
			errorGroupId: bumped.group.id,
			created: assignment.created || bumped.group.created,
			environment: event.environment,
		});

		eventGroupingRefs[eventIndex] = assignment.groupingRef;

		const stored = await storeSampledOccurrence(trx, {
			organizationId: input.organizationId,
			projectId: input.projectId,
			event,
			errorGroupId: bumped.group.id,
			created: assignment.created || bumped.group.created,
			reopened: bumped.group.reopened,
			deployId: bumped.deployId,
			release,
			occurredAt,
			wireCulprit: createFingerprint(event, input.contextId).culprit,
			sampleKey: bumped.group.id,
			sampleCache,
		});

		if (stored) sampleCache.noteStored(bumped.group.id, stored.release, stored.environment);
	}

	for (const [summaryIndex, summary] of input.summaries.entries()) {
		if (!Number.isFinite(summary.count) || summary.count < 1) continue;
		const assignment = plan.summaryAssignments[summaryIndex];
		if (!assignment || assignment.legacySummarySkipped || assignment.errorGroupId.length === 0) {
			if (assignment?.legacySummarySkipped) {
				logger.warning('legacy_summary_skipped', input.contextId, {
					projectId: input.projectId,
					count: Math.floor(summary.count),
				});
			} else {
				logger.warning('Summary count skipped — no matching error group', input.contextId, {
					count: Math.floor(summary.count),
					release: summary.release.trim(),
					environment: summary.environment,
				});
			}
			continue;
		}

		const occurredAt = clampFutureOccurredAt(parseOccurredAt(summary.window_end));
		const release = summary.release.trim();
		const bumped = await bumpResolved(
			assignment,
			release,
			summary.environment,
			occurredAt,
			Math.floor(summary.count),
		);
		if (!bumped) continue;

		detectionGroups.push({
			errorGroupId: bumped.group.id,
			created: bumped.group.created,
			environment: summary.environment,
		});
		summaryGroupingRefs[summaryIndex] = assignment.groupingRef;
	}

	await errorGroupBuffer.flush(trx);

	return {
		tips: tipRows,
		detection: detectionGroups,
		createdDeploys,
		alertDeployIds: [...alertDeployIds],
		eventGroupingRefs,
		summaryGroupingRefs,
		...usage,
	};
};
