import { randomUUID } from 'node:crypto';
import type { IngestEvent } from '~core/data-types';
import { logger } from '~core/logger';
import { db } from '~db';
import { GROUPING_CANDIDATE_K } from '../constants';
import { insertErrorGroupRef } from '../grouping-refs/insert-error-group-ref';
import { lookupErrorGroupRef } from '../grouping-refs/lookup-error-group-ref';
import { wireGroupingRef } from '../grouping-refs/wire-grouping-ref';
import { buildGroupingDescription } from './build-grouping-description';
import { classifyErrorGroup } from './classify-error-group';
import { createSemanticErrorGroup } from './create-semantic-error-group';
import { embedGroupingDescription } from './embed-grouping-description';
import { findErrorGroupCandidates } from './find-error-group-candidates';
import { groupingDescriptionHash } from './grouping-description-hash';
import { lookupErrorGroupByDescriptionHash } from './lookup-error-group-by-description-hash';

export type SemanticGroupAssignment = {
	errorGroupId: string;
	groupingRef: string;
	created: boolean;
	unknownRef: boolean;
	legacySummarySkipped: boolean;
	embeddingInputTokens: number;
	groupingInputTokens: number;
	groupingOutputTokens: number;
	embedMs: number;
	searchMs: number;
	classifyMs: number;
	createdDeployId: string | null;
	createdDeployRelease: string | null;
};

const emptyUsage = {
	embeddingInputTokens: 0,
	groupingInputTokens: 0,
	groupingOutputTokens: 0,
	embedMs: 0,
	searchMs: 0,
	classifyMs: 0,
	createdDeployId: null,
	createdDeployRelease: null,
};

export const resolveSemanticErrorGroup = async (input: {
	organizationId: string;
	projectId: string;
	event: IngestEvent;
	occurredAt: Date;
	contextId: string;
	allowNewGroup: () => boolean;
	requireExisting: boolean;
	culprit: string | null;
}): Promise<SemanticGroupAssignment | null> => {
	const groupingRef = wireGroupingRef(input.event.grouping_ref);
	const hadGroupingRef = groupingRef !== undefined;

	const logStoppedAt = (
		step: 1 | 2 | 3 | 4,
		reason: string,
		fields: Record<string, string | number | boolean>,
	) => {
		logger.info(`semantic grouping stopped at step ${step}/4`, input.contextId, {
			reason,
			hadGroupingRef,
			...fields,
		});
	};

	if (input.requireExisting && groupingRef === undefined) {
		logger.warning('legacy_summary_skipped', input.contextId, {
			projectId: input.projectId,
		});

		return {
			errorGroupId: '',
			groupingRef: '',
			created: false,
			unknownRef: false,
			legacySummarySkipped: true,
			...emptyUsage,
		};
	}

	let unknownRef = false;
	if (groupingRef !== undefined) {
		const hit = await lookupErrorGroupRef(db, input.projectId, groupingRef);
		if (hit) {
			logStoppedAt(1, 'grouping_ref', { errorGroupId: hit, created: false });
			return {
				errorGroupId: hit,
				groupingRef,
				created: false,
				unknownRef: false,
				legacySummarySkipped: false,
				...emptyUsage,
			};
		}
		unknownRef = true;
		logger.warning('unknown_ref', input.contextId, {
			projectId: input.projectId,
			groupingRef,
		});
	}

	const description = buildGroupingDescription(input.event, input.contextId);
	const descriptionHash = groupingDescriptionHash(description);
	const hashedId = await lookupErrorGroupByDescriptionHash(db, input.projectId, descriptionHash);

	if (hashedId) {
		const mappedRef = groupingRef ?? randomUUID();
		const boundId = await insertErrorGroupRef(db, {
			groupingRef: mappedRef,
			errorGroupId: hashedId,
			projectId: input.projectId,
		});
		logStoppedAt(2, 'description_hash', {
			errorGroupId: boundId,
			created: false,
		});
		return {
			errorGroupId: boundId,
			groupingRef: mappedRef,
			created: false,
			unknownRef,
			legacySummarySkipped: false,
			...emptyUsage,
		};
	}

	const embedStarted = Date.now();
	const embedded = await embedGroupingDescription(description);
	const embedMs = Date.now() - embedStarted;
	const searchStarted = Date.now();

	const candidates = await findErrorGroupCandidates(
		db,
		input.projectId,
		embedded.embedding,
		GROUPING_CANDIDATE_K,
	);

	const searchMs = Date.now() - searchStarted;
	logger.info('semantic grouping step 3/4 embed and search', input.contextId, {
		candidateCount: candidates.length,
		embedMs,
		searchMs,
	});

	let errorGroupId: string | null = null;
	let groupingInputTokens = 0;
	let groupingOutputTokens = 0;
	let classifyMs = 0;

	const decidedCandidateIds = new Set<string>();
	for (const candidate of candidates) {
		decidedCandidateIds.add(candidate.errorGroupId);
	}

	if (candidates.length > 0) {
		const classifyStarted = Date.now();
		const classified = await classifyErrorGroup({
			description,
			candidates,
			contextId: input.contextId,
		});
		classifyMs += Date.now() - classifyStarted;
		groupingInputTokens += classified.inputTokens;
		groupingOutputTokens += classified.outputTokens;
		errorGroupId = classified.errorGroupId;
	}

	let created = false;
	if (errorGroupId === null) {
		if (input.requireExisting) return null;
		const mintedRef = groupingRef ?? randomUUID();

		const createdGroup = await createSemanticErrorGroup({
			organizationId: input.organizationId,
			projectId: input.projectId,
			description,
			embedding: embedded.embedding,
			message: input.event.message,
			errorType: input.event.type,
			errorCode: input.event.code ?? null,
			culprit: input.culprit,
			release: input.event.release.trim(),
			environment: input.event.environment,
			occurredAt: input.occurredAt,
			contextId: input.contextId,
			allowNewGroup: input.allowNewGroup,
			groupingRef: mintedRef,
			decidedCandidateIds,
		});

		if (!createdGroup) return null;

		errorGroupId = createdGroup.errorGroupId;
		created = createdGroup.created;
		groupingInputTokens += createdGroup.groupingInputTokens;
		groupingOutputTokens += createdGroup.groupingOutputTokens;
		const mappedRef = mintedRef;

		logStoppedAt(
			candidates.length > 0 ? 4 : 3,
			candidates.length === 0 ? 'no_candidates' : created ? 'classify_none' : 'classify_match',
			{
				errorGroupId,
				created,
				candidateCount: candidates.length,
				embedMs,
				searchMs,
				classifyMs,
			},
		);

		return {
			errorGroupId,
			groupingRef: mappedRef,
			created,
			unknownRef,
			legacySummarySkipped: false,
			embeddingInputTokens: embedded.inputTokens,
			groupingInputTokens,
			groupingOutputTokens,
			embedMs,
			searchMs,
			classifyMs,
			createdDeployId: createdGroup.createdDeployId,
			createdDeployRelease: createdGroup.createdDeployRelease,
		};
	}

	const mappedRef = groupingRef ?? randomUUID();

	const boundId = await insertErrorGroupRef(db, {
		groupingRef: mappedRef,
		errorGroupId,
		projectId: input.projectId,
	});

	logStoppedAt(4, 'classify_match', {
		errorGroupId: boundId,
		created: false,
		candidateCount: candidates.length,
		embedMs,
		searchMs,
		classifyMs,
	});

	return {
		errorGroupId: boundId,
		groupingRef: mappedRef,
		created: false,
		unknownRef,
		legacySummarySkipped: false,
		embeddingInputTokens: embedded.inputTokens,
		groupingInputTokens,
		groupingOutputTokens,
		embedMs,
		searchMs,
		classifyMs,
		createdDeployId: null,
		createdDeployRelease: null,
	};
};
