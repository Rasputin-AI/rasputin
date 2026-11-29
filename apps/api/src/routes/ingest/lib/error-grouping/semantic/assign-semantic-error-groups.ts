import type { IngestEvent, IngestSummary } from '~core/data-types';
import { logger } from '~core/logger';
import { db } from '~db';
import { runWithConcurrency } from '~utils/async';
import { clampFutureOccurredAt, parseOccurredAt } from '../../deploys';
import { createFingerprint } from '../../fingerprint/create-fingerprint';
import { ingestEventFromSummary } from '../../ingest-event-from-summary';
import { countOrganizationMonthlyErrorGroups } from '../bump-counts/count-organization-monthly-error-groups';
import { createOrganizationMonthlyErrorGroupGate } from '../bump-counts/organization-monthly-error-group-gate';
import { GROUPING_CLASSIFY_CONCURRENCY } from '../constants';
import { insertErrorGroupRef } from '../grouping-refs/insert-error-group-ref';
import { lookupErrorGroupRef } from '../grouping-refs/lookup-error-group-ref';
import { reapExpiredErrorGroupRefs } from '../grouping-refs/reap-expired-error-group-refs';
import { wireGroupingRef } from '../grouping-refs/wire-grouping-ref';
import { reapEmptyErrorGroups } from '../reap-empty-error-groups';
import { buildGroupingDescription } from './build-grouping-description';
import { groupingDescriptionHash } from './grouping-description-hash';
import {
	resolveSemanticErrorGroup,
	type SemanticGroupAssignment,
} from './resolve-semantic-error-group';

export type SemanticGroupingPlan = {
	eventAssignments: (SemanticGroupAssignment | null)[];
	summaryAssignments: (SemanticGroupAssignment | null)[];
	createdDeploys: Map<string, string>;
	embeddingInputTokens: number;
	groupingInputTokens: number;
	groupingOutputTokens: number;
	groupingRequestCount: number;
};

type ApplyItem = {
	groupingRef: string | undefined;
	apply: (assignment: SemanticGroupAssignment | null) => void;
};

type UniqueClassify = {
	event: IngestEvent;
	occurredAt: Date;
	allowCreate: boolean;
	culprit: string | null;
	applies: ApplyItem[];
};

const descriptionKey = (event: IngestEvent, contextId: string): string => {
	return groupingDescriptionHash(buildGroupingDescription(event, contextId));
};

const emptyAssignment = (groupingRef: string, errorGroupId: string): SemanticGroupAssignment => ({
	errorGroupId,
	groupingRef,
	created: false,
	unknownRef: false,
	legacySummarySkipped: false,
	embeddingInputTokens: 0,
	groupingInputTokens: 0,
	groupingOutputTokens: 0,
	embedMs: 0,
	searchMs: 0,
	classifyMs: 0,
	createdDeployId: null,
	createdDeployRelease: null,
});

export const prepareSemanticGroupingPlan = async (input: {
	organizationId: string;
	projectId: string;
	events: IngestEvent[];
	summaries: IngestSummary[];
	contextId: string;
}): Promise<SemanticGroupingPlan> => {
	await db.transaction().execute(async (trx) => {
		await reapEmptyErrorGroups(trx, input.projectId);
		await reapExpiredErrorGroupRefs(trx, input.projectId);
	});

	const monthlyErrorGroupCount = await countOrganizationMonthlyErrorGroups(
		db,
		input.organizationId,
	);
	const monthlyErrorGroupGate = createOrganizationMonthlyErrorGroupGate(monthlyErrorGroupCount);
	const createdDeploys = new Map<string, string>();
	const eventAssignments: (SemanticGroupAssignment | null)[] = input.events.map(() => null);
	const summaryAssignments: (SemanticGroupAssignment | null)[] = input.summaries.map(() => null);
	const uniqueJobs = new Map<string, UniqueClassify>();

	const queueClassify = (
		event: IngestEvent,
		occurredAt: Date,
		allowCreate: boolean,
		apply: (assignment: SemanticGroupAssignment | null) => void,
	): void => {
		const groupingRef = wireGroupingRef(event.grouping_ref);
		const key = descriptionKey(event, input.contextId);
		const existing = uniqueJobs.get(key);
		if (existing) {
			existing.applies.push({ groupingRef, apply });
			existing.allowCreate = existing.allowCreate || allowCreate;
			return;
		}
		uniqueJobs.set(key, {
			event,
			occurredAt,
			allowCreate,
			culprit: createFingerprint(event, input.contextId).culprit,
			applies: [{ groupingRef, apply }],
		});
	};

	const assignFromRef = async (
		event: IngestEvent,
		occurredAt: Date,
		allowCreate: boolean,
		apply: (assignment: SemanticGroupAssignment | null) => void,
	): Promise<void> => {
		const groupingRef = wireGroupingRef(event.grouping_ref);
		if (groupingRef !== undefined) {
			const hit = await lookupErrorGroupRef(db, input.projectId, groupingRef);
			if (hit) {
				apply(emptyAssignment(groupingRef, hit));
				return;
			}
		} else if (!allowCreate) {
			apply({
				...emptyAssignment('', ''),
				legacySummarySkipped: true,
			});
			return;
		}
		queueClassify(event, occurredAt, allowCreate, apply);
	};

	for (const [eventIndex, event] of input.events.entries()) {
		await assignFromRef(
			event,
			clampFutureOccurredAt(parseOccurredAt(event.occurred_at)),
			true,
			(assignment) => {
				eventAssignments[eventIndex] = assignment;
			},
		);
	}

	for (const [summaryIndex, summary] of input.summaries.entries()) {
		if (!Number.isFinite(summary.count) || summary.count < 1) continue;
		await assignFromRef(
			ingestEventFromSummary(summary),
			clampFutureOccurredAt(parseOccurredAt(summary.window_end)),
			false,
			(assignment) => {
				summaryAssignments[summaryIndex] = assignment;
			},
		);
	}

	const usage = {
		embeddingInputTokens: 0,
		groupingInputTokens: 0,
		groupingOutputTokens: 0,
		groupingRequestCount: 0,
	};

	await runWithConcurrency([...uniqueJobs.values()], GROUPING_CLASSIFY_CONCURRENCY, async (job) => {
		const assignment = await resolveSemanticErrorGroup({
			organizationId: input.organizationId,
			projectId: input.projectId,
			event: job.event,
			occurredAt: job.occurredAt,
			contextId: input.contextId,
			allowNewGroup: job.allowCreate ? monthlyErrorGroupGate.allowCreate : () => false,
			requireExisting: !job.allowCreate,
			culprit: job.culprit,
		});

		if (!assignment) {
			for (const item of job.applies) item.apply(null);
			return;
		}

		usage.embeddingInputTokens += assignment.embeddingInputTokens;
		usage.groupingInputTokens += assignment.groupingInputTokens;
		usage.groupingOutputTokens += assignment.groupingOutputTokens;
		if (assignment.groupingInputTokens > 0 || assignment.groupingOutputTokens > 0) {
			usage.groupingRequestCount += 1;
		}
		if (assignment.createdDeployId && assignment.createdDeployRelease) {
			createdDeploys.set(assignment.createdDeployId, assignment.createdDeployRelease);
		}

		const boundByRef = new Map<string, string>();
		if (assignment.groupingRef.length > 0 && assignment.errorGroupId.length > 0) {
			boundByRef.set(assignment.groupingRef, assignment.errorGroupId);
		}

		for (const item of job.applies) {
			if (item.groupingRef === undefined || assignment.errorGroupId.length === 0) {
				item.apply(assignment);
				continue;
			}
			let boundId = boundByRef.get(item.groupingRef);
			if (boundId === undefined) {
				boundId = await insertErrorGroupRef(db, {
					groupingRef: item.groupingRef,
					errorGroupId: assignment.errorGroupId,
					projectId: input.projectId,
				});
				boundByRef.set(item.groupingRef, boundId);
				if (boundId !== assignment.errorGroupId) {
					logger.warning('extra grouping_ref already bound to a different group', input.contextId, {
						projectId: input.projectId,
						groupingRef: item.groupingRef,
						assignedErrorGroupId: assignment.errorGroupId,
						boundErrorGroupId: boundId,
					});
				}
			}
			if (boundId === assignment.errorGroupId && item.groupingRef === assignment.groupingRef) {
				item.apply(assignment);
				continue;
			}
			item.apply({
				...assignment,
				errorGroupId: boundId,
				groupingRef: item.groupingRef,
				created: false,
			});
		}
	});

	return {
		eventAssignments,
		summaryAssignments,
		createdDeploys,
		...usage,
	};
};
