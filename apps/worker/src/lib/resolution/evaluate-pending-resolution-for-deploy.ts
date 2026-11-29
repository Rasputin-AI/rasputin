import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import type { PendingResolutionType } from '~db/schemas';
import { ErrorGroups } from '~db/services';
import { OpenCodeClient } from '~integrations/server';

type DeployRow = {
	id: string;
	project_id: string;
	release: string;
	first_seen_at: Date;
};

type ContainsCommit = (commitSha: string) => Promise<boolean>;

type PendingResolutionGroup = {
	id: string;
	pending_resolution_type: PendingResolutionType;
	pending_resolution_commit_sha: string | null;
	pending_resolution_requested_at: Date;
};

export const loadPendingResolutionGroups = async (
	deploy: DeployRow,
): Promise<PendingResolutionGroup[]> => {
	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'pending_resolution_type',
			'pending_resolution_commit_sha',
			'pending_resolution_requested_at',
		])
		.where('project_id', '=', deploy.project_id)
		.where('resolution_state', '=', 'open')
		.where('pending_resolution_type', 'is not', null)
		.where('pending_resolution_requested_at', 'is not', null)
		.where('pending_resolution_requested_at', '<', deploy.first_seen_at)
		.execute();

	return rows.flatMap((row) => {
		if (!row.pending_resolution_type || !row.pending_resolution_requested_at) return [];

		return [
			{
				id: row.id,
				pending_resolution_type: row.pending_resolution_type,
				pending_resolution_commit_sha: row.pending_resolution_commit_sha,
				pending_resolution_requested_at: row.pending_resolution_requested_at,
			},
		];
	});
};

const resolveNextDeployPending = async (
	group: PendingResolutionGroup,
	deploy: DeployRow,
	contextId: string,
): Promise<void> => {
	if (group.pending_resolution_type !== 'next_deploy') return;

	const result = await ErrorGroups.resolveFromDeploy(
		group.id,
		deploy.id,
		'ancestry',
		contextId,
		deploy.first_seen_at,
	);

	if (result.status === 'resolved') {
		await OpenCodeClient.cleanupResolvedWorkspaces(contextId, group.id);
		logger.info('Resolved pending next deploy', contextId, {
			errorGroupId: group.id,
			deployId: deploy.id,
		});
	}
};

const resolveCommitPending = async (
	group: PendingResolutionGroup,
	deploy: DeployRow,
	containsCommit: ContainsCommit | null,
	contextId: string,
): Promise<void> => {
	if (group.pending_resolution_type !== 'commit' || !group.pending_resolution_commit_sha) return;

	const targetSha = group.pending_resolution_commit_sha.trim().toLowerCase();
	const matched =
		(targetSha.length === 40 && targetSha === deploy.release.trim().toLowerCase()) ||
		(containsCommit !== null && (await containsCommit(targetSha)));

	if (!matched) return;

	const result = await ErrorGroups.resolveFromDeploy(
		group.id,
		deploy.id,
		'ancestry',
		contextId,
		deploy.first_seen_at,
	);

	if (result.status === 'resolved') {
		await OpenCodeClient.cleanupResolvedWorkspaces(contextId, group.id);
		logger.info('Resolved pending commit deploy', contextId, {
			errorGroupId: group.id,
			deployId: deploy.id,
			commitSha: group.pending_resolution_commit_sha,
		});
	}
};

export const evaluatePendingResolutionForDeploy = async (
	deploy: DeployRow,
	containsCommit: ContainsCommit | null,
	contextId: string,
	groups: PendingResolutionGroup[],
): Promise<void> => {
	if (groups.length === 0) return;

	for (const group of groups) {
		if (group.pending_resolution_type === 'next_deploy') {
			await resolveNextDeployPending(group, deploy, contextId);
			continue;
		}

		await resolveCommitPending(group, deploy, containsCommit, contextId);
	}
};
