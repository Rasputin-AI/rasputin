import { TABLES } from '~core/constants';
import { isGitSha } from '~core/lib/is-git-sha';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { PendingResolutionType } from '../../../schemas/error-group-schema';

export type SetErrorGroupPendingResolutionInput = {
	type: PendingResolutionType;
	commitSha?: string;
};

export type SetErrorGroupPendingResolutionResult =
	| {
			status: 'updated';
			pendingResolutionType: PendingResolutionType;
			pendingResolutionCommitSha: string | null;
			pendingResolutionRequestedAt: Date;
	  }
	| { status: 'not_found' }
	| { status: 'not_open' }
	| { status: 'invalid_commit_sha' };

export const setErrorGroupPendingResolution = async (
	errorGroupId: string,
	input: SetErrorGroupPendingResolutionInput,
	contextId: string,
	now = new Date(),
): Promise<SetErrorGroupPendingResolutionResult> => {
	const { type, commitSha } = input;

	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'resolution_state', 'classification'])
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!group || group.classification === 'noise') return { status: 'not_found' };
	if (group.resolution_state !== 'open') return { status: 'not_open' };

	let pendingResolutionCommitSha: string | null = null;
	if (type === 'commit') {
		if (!commitSha || !isGitSha(commitSha)) return { status: 'invalid_commit_sha' };
		pendingResolutionCommitSha = commitSha;
	}

	await db
		.updateTable(TABLES.ErrorGroup)
		.set({
			pending_resolution_type: type,
			pending_resolution_commit_sha: pendingResolutionCommitSha,
			pending_resolution_requested_at: now,
			updated_at: now,
		})
		.where('id', '=', errorGroupId)
		.execute();

	logger.info('Set error group pending resolution', contextId, {
		errorGroupId,
		pendingResolutionType: type,
		pendingResolutionCommitSha,
	});

	return {
		status: 'updated',
		pendingResolutionType: type,
		pendingResolutionCommitSha,
		pendingResolutionRequestedAt: now,
	};
};
