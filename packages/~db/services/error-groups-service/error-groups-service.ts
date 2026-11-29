import type { DeployResolvedVia } from '../../schemas/schema-primitives';
import { findErrorGroupForOrganization } from './lib/find-error-group-for-organization';
import { findOccurrenceForRuntimeReplay } from './lib/find-occurrence-for-runtime-replay';
import { findOccurrenceForSourceFile } from './lib/find-occurrence-for-source-file';
import { findOccurrenceForStackSnippet } from './lib/find-occurrence-for-stack-snippet';
import { findOccurrenceRuntimeStateForUser } from './lib/find-occurrence-runtime-state-for-user';
import { getErrorGroupForUser } from './lib/get-error-group-for-user';
import { listErrorGroupOccurrenceFacts } from './lib/list-error-group-occurrence-facts';
import { listErrorGroupsForUser } from './lib/list-error-groups-for-user';
import { listOccurrencesForUser } from './lib/list-occurrences-for-user';
import {
	type ManualResolveErrorGroupResult,
	manualResolveErrorGroup,
} from './lib/manual-resolve-error-group';
import { markErrorGroupAsNoise } from './lib/mark-error-group-as-noise';
import {
	type ResolveErrorGroupFromDeployResult,
	resolveErrorGroupFromDeploy,
} from './lib/resolve-error-group-from-deploy';
import {
	type ResolveSilentErrorGroupResult,
	resolveSilentErrorGroup,
} from './lib/resolve-silent-error-group';
import {
	type SetErrorGroupPendingResolutionInput,
	type SetErrorGroupPendingResolutionResult,
	setErrorGroupPendingResolution,
} from './lib/set-error-group-pending-resolution';

export class ErrorGroups {
	static listForUser = listErrorGroupsForUser;
	static getForUser = getErrorGroupForUser;
	static listOccurrencesForUser = listOccurrencesForUser;
	static findRuntimeStateForUser = findOccurrenceRuntimeStateForUser;
	static findForOrganization = findErrorGroupForOrganization;
	static findOccurrenceForRuntimeReplay = findOccurrenceForRuntimeReplay;
	static findOccurrenceForSourceFile = findOccurrenceForSourceFile;
	static findOccurrenceForStackSnippet = findOccurrenceForStackSnippet;
	static listOccurrenceFacts = listErrorGroupOccurrenceFacts;
	static markAsNoise = markErrorGroupAsNoise;

	static async manualResolve(
		errorGroupId: string,
		contextId: string,
		now: Date = new Date(),
	): Promise<ManualResolveErrorGroupResult> {
		return manualResolveErrorGroup(errorGroupId, contextId, now);
	}

	static async resolveSilent(
		errorGroupId: string,
		contextId: string,
		cutoff: Date,
		now = new Date(),
	): Promise<ResolveSilentErrorGroupResult> {
		return resolveSilentErrorGroup(errorGroupId, contextId, cutoff, now);
	}

	static async setPendingResolution(
		errorGroupId: string,
		input: SetErrorGroupPendingResolutionInput,
		contextId: string,
		now = new Date(),
	): Promise<SetErrorGroupPendingResolutionResult> {
		return setErrorGroupPendingResolution(errorGroupId, input, contextId, now);
	}

	static async resolveFromDeploy(
		errorGroupId: string,
		deployId: string,
		via: DeployResolvedVia,
		contextId: string,
		resolvedAt: Date,
		investigationId: string | null = null,
	): Promise<ResolveErrorGroupFromDeployResult> {
		return resolveErrorGroupFromDeploy(
			errorGroupId,
			deployId,
			via,
			contextId,
			resolvedAt,
			investigationId,
		);
	}
}
