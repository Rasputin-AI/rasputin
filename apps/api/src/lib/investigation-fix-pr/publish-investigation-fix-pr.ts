import { TABLES } from '~core/constants';
import { buildFixAttemptBranchName } from '~core/lib';
import { canPublishInvestigationFixPr } from '~core/lib/resolution';
import { logger } from '~core/logger';
import { db } from '~db';
import { Conversations, ProjectIntegrations } from '~db/services';
import { Github } from '~integrations/server';
import {
	buildInvestigationFixCommitMessage,
	buildInvestigationFixPrTitle,
	formatInvestigationFixPrBody,
} from './format-investigation-fix-pr';

export type PublishInvestigationFixPrResult =
	| {
			status: 'created' | 'updated' | 'existing';
			prNumber: number;
			prUrl: string;
			revisionId: string;
	  }
	| { status: 'not_found' }
	| { status: 'not_completed' }
	| { status: 'read_only' }
	| { status: 'not_eligible' }
	| { status: 'fix_not_ready' }
	| { status: 'invalid_patch' }
	| { status: 'stale_revision' }
	| { status: 'branch_changed' }
	| { status: 'pr_closed' }
	| { status: 'no_github' }
	| { status: 'permission_denied' }
	| { status: 'repo_not_found' }
	| { status: 'github_error'; message: string };

export const publishInvestigationFixPr = async (
	input: { investigationId: string; organizationId: string; revisionId: string },
	contextId: string,
): Promise<PublishInvestigationFixPrResult> => {
	const { investigationId, organizationId, revisionId } = input;

	const investigation = await db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.leftJoin(TABLES.Conversation, 'conversations.id', 'investigations.conversation_id')
		.select([
			'investigations.id',
			'investigations.organization_id',
			'investigations.project_id',
			'investigations.status',
			'investigations.confidence',
			'investigations.conversation_id',
			'investigations.error_group_id',
			'investigations.fix_pr_number',
			'investigations.fix_pr_revision_id',
			'investigations.remediation_type',
			'error_groups.resolution_state',
			'conversations.status as conversation_status',
			'conversations.boxd_machine_id',
			'conversations.opencode_server_url',
			'conversations.opencode_session_id',
		])
		.where('investigations.id', '=', investigationId)
		.where('investigations.organization_id', '=', organizationId)
		.executeTakeFirst();

	if (!investigation) return { status: 'not_found' };
	if (investigation.status !== 'completed') return { status: 'not_completed' };
	if (!investigation.conversation_id) return { status: 'fix_not_ready' };

	// Saved fixes outlive their workspace; publishing still follows the conversation's lifecycle.
	if (
		investigation.resolution_state === 'resolved' ||
		investigation.conversation_status !== 'open' ||
		!investigation.boxd_machine_id ||
		!investigation.opencode_server_url ||
		!investigation.opencode_session_id
	)
		return { status: 'read_only' };

	const active = await Conversations.loadTurn(investigation.conversation_id);
	if (active) return { status: 'fix_not_ready' };

	const revisions = await Conversations.loadRevisions(investigation.conversation_id);

	const revision = revisions.fix;
	if (!revision) return { status: 'fix_not_ready' };

	// Never silently publish a different patch than the one reviewed in the browser.
	if (revision.id !== revisionId) return { status: 'stale_revision' };

	// Unified diffs can end on a whitespace-only context line; do not trim the patch.
	const patch = revision.content.patch;

	const patchSummary =
		investigation.fix_pr_number && !patch.trim()
			? 'Remove the previously proposed fix.'
			: revisions.report?.content.report?.patch_summary?.trim();

	if (!patchSummary) return { status: 'fix_not_ready' };

	if (
		!canPublishInvestigationFixPr({
			status: investigation.status,
			fixPrNumber: investigation.fix_pr_number,
			hasCodeFixPatch: !!patch.trim(),
			confidence: investigation.confidence,
			remediationType: investigation.remediation_type,
		})
	) {
		return { status: 'not_eligible' };
	}

	const errorGroup = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'message'])
		.where('id', '=', investigation.error_group_id)
		.executeTakeFirst();

	if (!errorGroup) return { status: 'not_found' };

	const baseSha = revision.content.base_sha.trim();
	if (!baseSha) {
		return {
			status: 'github_error',
			message: 'Investigation has no deploy commit to apply the patch against.',
		};
	}

	const github = await ProjectIntegrations.getGithubWriteContext(
		investigation.project_id,
		investigation.organization_id,
		contextId,
	);
	if (!github) return { status: 'no_github' };

	const previous = investigation.fix_pr_revision_id
		? await Conversations.loadFixRevision(
				investigation.conversation_id,
				investigation.fix_pr_revision_id,
			)
		: null;
	if (investigation.fix_pr_number && !previous) return { status: 'fix_not_ready' };

	const branchName = buildFixAttemptBranchName(investigationId, baseSha);

	const prBody = formatInvestigationFixPrBody({
		investigationId,
		errorMessage: errorGroup.message,
		patchSummary,
	});

	const commitMessage = buildInvestigationFixCommitMessage({
		investigationId,
		summary: patchSummary,
	});

	const prTitle = buildInvestigationFixPrTitle({
		investigationId,
	});

	const githubClient = Github.forInstallation(github.installationId);

	const prResult = await githubClient.publishFixPr({
		repoFullName: github.repoFullName,
		branchName,
		baseSha,
		patch,
		prNumber: investigation.fix_pr_number,
		previousFix: previous
			? { baseSha: previous.content.base_sha, patch: previous.content.patch }
			: null,
		commitMessage,
		prTitle,
		prBody,
	});

	if ('error' in prResult) {
		logger.warning('Failed to publish investigation fix PR', contextId, {
			investigationId,
			code: prResult.error.code,
			message: prResult.error.message,
		});

		switch (prResult.error.code) {
			case 'permission_denied':
				return { status: 'permission_denied' };
			case 'repo_not_found':
				return { status: 'repo_not_found' };
			case 'invalid_patch':
				return { status: 'invalid_patch' };
			case 'branch_changed':
				return { status: 'branch_changed' };
			case 'pr_closed':
				return { status: 'pr_closed' };
			default:
				return { status: 'github_error', message: prResult.error.message };
		}
	}

	try {
		const proposedInvestigation = await db
			.updateTable(TABLES.Investigation)
			.set({
				fix_pr_number: prResult.prNumber,
				fix_pr_revision_id: revision.id,
			})
			.where('id', '=', investigationId)
			.where(
				'fix_pr_revision_id',
				investigation.fix_pr_revision_id === null ? 'is' : '=',
				investigation.fix_pr_revision_id,
			)
			.returning('id')
			.executeTakeFirst();

		if (!proposedInvestigation) {
			const current = await db
				.selectFrom(TABLES.Investigation)
				.select('fix_pr_revision_id')
				.where('id', '=', investigationId)
				.executeTakeFirst();
			if (current?.fix_pr_revision_id !== revision.id) return { status: 'stale_revision' };
		}
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to record the fix PR.';

		logger.error('Failed to record investigation fix PR', contextId, {
			investigationId,
			error,
		});

		return { status: 'github_error', message };
	}

	logger.info('Published investigation fix PR', contextId, {
		investigationId,
		prNumber: prResult.prNumber,
		prUrl: prResult.prUrl,
	});

	return { ...prResult, revisionId: revision.id };
};
