import { TABLES } from '~core/constants';
import { matchFixInCommitRange } from '~core/lib/resolution';
import { logger } from '~core/logger';
import { db } from '~db';
import type { Environment } from '~db/schemas/schema-primitives';
import { ErrorGroups, ProjectIntegrations } from '~db/services';
import { Github, OpenCodeClient } from '~integrations/server';
import {
	evaluatePendingResolutionForDeploy,
	loadPendingResolutionGroups,
} from './evaluate-pending-resolution-for-deploy';

type DeployRow = {
	id: string;
	organization_id: string;
	project_id: string;
	release: string;
	environment: Environment;
	first_seen_at: Date;
};

type ProposedInvestigation = {
	id: string;
	error_group_id: string;
	organization_id: string;
	project_id: string;
};

type CompareCommit = { sha: string; message: string };

type CompareResult =
	| { status: 'ok'; commits: CompareCommit[] }
	| { status: 'error'; message: string };

const loadDeploy = async (deployId: string): Promise<DeployRow | undefined> => {
	return db
		.selectFrom(TABLES.Deploy)
		.select(['id', 'organization_id', 'project_id', 'release', 'environment', 'first_seen_at'])
		.where('id', '=', deployId)
		.executeTakeFirst();
};

const loadPreviousDeploy = async (deploy: DeployRow): Promise<DeployRow | null> => {
	const row = await db
		.selectFrom(TABLES.Deploy)
		.select(['id', 'organization_id', 'project_id', 'release', 'environment', 'first_seen_at'])
		.where('project_id', '=', deploy.project_id)
		.where('environment', '=', deploy.environment)
		.where('first_seen_at', '<', deploy.first_seen_at)
		.orderBy('first_seen_at', 'desc')
		.limit(1)
		.executeTakeFirst();

	return row ?? null;
};

const compareDeployToPrevious = async (
	deploy: DeployRow,
	previous: DeployRow,
	client: Github,
	repoFullName: string,
): Promise<CompareResult> => {
	const compare = await client.compareCommits(repoFullName, previous.release, deploy.release);

	return 'error' in compare
		? { status: 'error', message: compare.error.message }
		: { status: 'ok', commits: compare.commits };
};

const recordMatch = async (
	investigation: ProposedInvestigation,
	deploy: DeployRow,
	commits: CompareCommit[],
	contextId: string,
): Promise<boolean> => {
	const match = matchFixInCommitRange({
		investigationId: investigation.id,
		commits,
	});

	if (!match) return false;

	const result = await ErrorGroups.resolveFromDeploy(
		investigation.error_group_id,
		deploy.id,
		match.via,
		contextId,
		deploy.first_seen_at,
		investigation.id,
	);

	if (result.status === 'resolved') {
		await OpenCodeClient.cleanupResolvedWorkspaces(contextId, investigation.error_group_id);
		logger.info('Fix deploy containment matched', contextId, {
			investigationId: investigation.id,
			deployId: deploy.id,
			via: match.via,
		});
	}

	return true;
};

export const evaluateContainmentForDeploy = async (
	deployId: string,
	contextId: string,
): Promise<void> => {
	const deploy = await loadDeploy(deployId);
	if (!deploy) return;

	const investigations = await db
		.selectFrom(TABLES.Investigation)
		.select(['id', 'organization_id', 'project_id', 'error_group_id'])
		.where('project_id', '=', deploy.project_id)
		.where('fix_pr_number', 'is not', null)
		.where(({ exists, not, selectFrom }) =>
			not(
				exists(
					selectFrom(TABLES.ErrorGroupEvent)
						.select('id')
						.whereRef('investigation_id', '=', 'investigations.id')
						.whereRef('error_group_id', '=', 'investigations.error_group_id')
						.where('type', '=', 'fix_deployed'),
				),
			),
		)
		.execute();

	const pendingResolutionGroups = await loadPendingResolutionGroups(deploy);

	// Next-deployment requests need no GitHub verification. Finish them before
	// GitHub context lookup, client setup, or commit comparisons can fail.
	await evaluatePendingResolutionForDeploy(
		deploy,
		null,
		contextId,
		pendingResolutionGroups.filter((group) => group.pending_resolution_type === 'next_deploy'),
	);

	const pendingCommitGroups = pendingResolutionGroups.filter(
		(group) => group.pending_resolution_type === 'commit',
	);

	const needsGithub = investigations.length > 0 || pendingCommitGroups.length > 0;

	const github = needsGithub
		? await ProjectIntegrations.getGithubWriteContext(
				deploy.project_id,
				deploy.organization_id,
				contextId,
			)
		: null;

	if (needsGithub && !github) {
		logger.warning('Skipping investigation deploy containment — GitHub not configured', contextId, {
			deployId: deploy.id,
			projectId: deploy.project_id,
		});
	}

	const client = github ? Github.forInstallation(github.installationId) : null;
	const commitMatches = new Map<string, boolean>();
	const containsCommit =
		client && github
			? async (commitSha: string): Promise<boolean> => {
					const cached = commitMatches.get(commitSha);
					if (cached !== undefined) return cached;
					// Compare the target itself to this release; no previous deploy is needed.
					const result = await client.compareCommits(
						github.repoFullName,
						commitSha,
						deploy.release,
					);
					if ('error' in result) {
						throw new Error(`Commit containment compare failed: ${result.error.message}`);
					}
					const matched = result.status === 'ahead' || result.status === 'identical';
					commitMatches.set(commitSha, matched);
					return matched;
				}
			: null;

	await evaluatePendingResolutionForDeploy(deploy, containsCommit, contextId, pendingCommitGroups);

	if (!github || !client || investigations.length === 0) return;

	const previous = await loadPreviousDeploy(deploy);
	const compare = previous
		? await compareDeployToPrevious(deploy, previous, client, github.repoFullName)
		: null;

	if (compare?.status === 'error') {
		throw new Error(
			`Deploy containment compare failed (${previous?.release} → ${deploy.release}): ${compare.message}`,
		);
	}

	for (const investigation of investigations) {
		if (!previous || !compare || compare.status !== 'ok') continue;

		await recordMatch(investigation, deploy, compare.commits, contextId);
	}
};
