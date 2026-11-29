import { db } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { resolveDeploy } from '../../deploys/resolve-deploy';
import { GROUPING_CANDIDATE_K } from '../constants';
import { insertErrorGroupRef } from '../grouping-refs/insert-error-group-ref';
import { classifyErrorGroup } from './classify-error-group';
import type { ErrorGroupCandidate } from './find-error-group-candidates';
import { findErrorGroupCandidates } from './find-error-group-candidates';
import { groupingDescriptionHash } from './grouping-description-hash';
import { insertErrorGroup } from './insert-error-group';
import { lockErrorGroupCreate } from './lock-error-group-create';
import { lookupErrorGroupByDescriptionHash } from './lookup-error-group-by-description-hash';
import { upsertErrorGroupSearchDoc } from './upsert-error-group-search-doc';

type CreateSemanticErrorGroupInput = {
	organizationId: string;
	projectId: string;
	description: string;
	embedding: number[];
	message: string;
	errorType: string;
	errorCode: string | null;
	culprit: string | null;
	release: string;
	environment: Environment;
	occurredAt: Date;
	contextId: string;
	allowNewGroup: () => boolean;
	groupingRef: string;
	decidedCandidateIds: Set<string>;
};

type CreateSemanticErrorGroupResult = {
	errorGroupId: string;
	created: boolean;
	groupingInputTokens: number;
	groupingOutputTokens: number;
	createdDeployId: string | null;
	createdDeployRelease: string | null;
};

type SearchTxnOutcome =
	| { kind: 'ready-to-insert' }
	| { kind: 'hash-hit'; errorGroupId: string }
	| { kind: 'new-candidates'; candidates: ErrorGroupCandidate[] };

type InsertTxnOutcome =
	| { kind: 'created'; errorGroupId: string }
	| { kind: 'hash-hit'; errorGroupId: string }
	| { kind: 'capped' }
	| { kind: 'new-candidates'; candidates: ErrorGroupCandidate[] };

const lockedSearch = async (
	projectId: string,
	embedding: number[],
	descriptionHash: string,
	groupingRef: string,
	decided: Set<string>,
): Promise<SearchTxnOutcome> => {
	return db.transaction().execute(async (trx) => {
		await lockErrorGroupCreate(trx, projectId);

		const hashed = await lookupErrorGroupByDescriptionHash(trx, projectId, descriptionHash);
		if (hashed) {
			const boundId = await insertErrorGroupRef(trx, {
				groupingRef,
				errorGroupId: hashed,
				projectId,
			});
			return { kind: 'hash-hit', errorGroupId: boundId };
		}

		const candidates = await findErrorGroupCandidates(
			trx,
			projectId,
			embedding,
			GROUPING_CANDIDATE_K,
		);
		const newlyVisible = candidates.filter((candidate) => !decided.has(candidate.errorGroupId));
		if (newlyVisible.length > 0) {
			return { kind: 'new-candidates', candidates: newlyVisible };
		}
		return { kind: 'ready-to-insert' };
	});
};

export const createSemanticErrorGroup = async (
	input: CreateSemanticErrorGroupInput,
): Promise<CreateSemanticErrorGroupResult | null> => {
	const descriptionHash = groupingDescriptionHash(input.description);
	const decided = new Set(input.decidedCandidateIds);
	let groupingInputTokens = 0;
	let groupingOutputTokens = 0;
	let createdDeployId: string | null = null;
	let createdDeployRelease: string | null = null;
	let reservedCreateSlot = false;

	const allowOnce = (): boolean => {
		if (reservedCreateSlot) return true;
		if (!input.allowNewGroup()) return false;
		reservedCreateSlot = true;
		return true;
	};

	const matchedExisting = (errorGroupId: string): CreateSemanticErrorGroupResult => ({
		errorGroupId,
		created: false,
		groupingInputTokens,
		groupingOutputTokens,
		createdDeployId,
		createdDeployRelease,
	});

	for (;;) {
		const searched = await lockedSearch(
			input.projectId,
			input.embedding,
			descriptionHash,
			input.groupingRef,
			decided,
		);
		if (searched.kind === 'hash-hit') {
			return matchedExisting(searched.errorGroupId);
		}
		if (searched.kind === 'new-candidates') {
			for (const candidate of searched.candidates) {
				decided.add(candidate.errorGroupId);
			}
			const classified = await classifyErrorGroup({
				description: input.description,
				candidates: searched.candidates,
				contextId: input.contextId,
			});
			groupingInputTokens += classified.inputTokens;
			groupingOutputTokens += classified.outputTokens;
			if (classified.errorGroupId !== null) {
				const boundId = await insertErrorGroupRef(db, {
					groupingRef: input.groupingRef,
					errorGroupId: classified.errorGroupId,
					projectId: input.projectId,
				});
				return matchedExisting(boundId);
			}
			continue;
		}

		if (!allowOnce()) return null;

		const deploy = await db.transaction().execute((trx) =>
			resolveDeploy(trx, {
				organizationId: input.organizationId,
				projectId: input.projectId,
				release: input.release,
				environment: input.environment,
				at: input.occurredAt,
				contextId: input.contextId,
			}),
		);
		if (deploy.created) {
			createdDeployId = deploy.deployId;
			createdDeployRelease = input.release;
		}

		const inserted = await db.transaction().execute(async (trx): Promise<InsertTxnOutcome> => {
			await lockErrorGroupCreate(trx, input.projectId);

			const hashed = await lookupErrorGroupByDescriptionHash(trx, input.projectId, descriptionHash);
			if (hashed) {
				const boundId = await insertErrorGroupRef(trx, {
					groupingRef: input.groupingRef,
					errorGroupId: hashed,
					projectId: input.projectId,
				});
				return { kind: 'hash-hit', errorGroupId: boundId };
			}

			const candidates = await findErrorGroupCandidates(
				trx,
				input.projectId,
				input.embedding,
				GROUPING_CANDIDATE_K,
			);
			const newlyVisible = candidates.filter((candidate) => !decided.has(candidate.errorGroupId));
			if (newlyVisible.length > 0) {
				return { kind: 'new-candidates', candidates: newlyVisible };
			}
			if (!reservedCreateSlot) return { kind: 'capped' };

			const errorGroupId = await insertErrorGroup(trx, {
				organizationId: input.organizationId,
				projectId: input.projectId,
				message: input.message,
				errorType: input.errorType,
				errorCode: input.errorCode,
				culprit: input.culprit,
				deployId: deploy.deployId,
				occurredAt: input.occurredAt,
			});
			await upsertErrorGroupSearchDoc(trx, {
				errorGroupId,
				projectId: input.projectId,
				description: input.description,
				embedding: input.embedding,
			});
			const boundId = await insertErrorGroupRef(trx, {
				groupingRef: input.groupingRef,
				errorGroupId,
				projectId: input.projectId,
			});
			if (boundId !== errorGroupId) {
				return { kind: 'hash-hit', errorGroupId: boundId };
			}
			return { kind: 'created', errorGroupId };
		});

		if (inserted.kind === 'capped') return null;
		if (inserted.kind === 'hash-hit') {
			return matchedExisting(inserted.errorGroupId);
		}
		if (inserted.kind === 'created') {
			return {
				errorGroupId: inserted.errorGroupId,
				created: true,
				groupingInputTokens,
				groupingOutputTokens,
				createdDeployId,
				createdDeployRelease,
			};
		}

		for (const candidate of inserted.candidates) {
			decided.add(candidate.errorGroupId);
		}
		const classified = await classifyErrorGroup({
			description: input.description,
			candidates: inserted.candidates,
			contextId: input.contextId,
		});
		groupingInputTokens += classified.inputTokens;
		groupingOutputTokens += classified.outputTokens;
		if (classified.errorGroupId !== null) {
			const boundId = await insertErrorGroupRef(db, {
				groupingRef: input.groupingRef,
				errorGroupId: classified.errorGroupId,
				projectId: input.projectId,
			});
			return matchedExisting(boundId);
		}
	}
};
