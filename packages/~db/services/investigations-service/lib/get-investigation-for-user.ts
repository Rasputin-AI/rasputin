import { TABLES } from '~core/constants';
import { buildErrorGroupUrl, buildGithubPrUrl, buildInvestigationUrl } from '~core/lib';
import { db } from '../../..';
import type { InvestigationResult } from '../../../schemas';
import { Conversations } from '../../conversations-service';
import { ProjectIntegrations } from '../../project-integrations-service';

const githubRepoFullName = (config: unknown) => {
	if (typeof config !== 'object' || config === null || Array.isArray(config)) return null;
	if (!('repo_full_name' in config)) return null;
	const name = config.repo_full_name;
	return typeof name === 'string' && name.length > 0 ? name : null;
};

const loadInvestigationResult = async (
	conversationId: string | null,
): Promise<InvestigationResult | null> => {
	if (!conversationId) return null;
	const revisions = await Conversations.loadRevisions(conversationId);
	if (revisions.report?.kind !== 'report') return null;
	return revisions.report.content.report;
};

export const getInvestigationForUser = async (input: {
	userId: string;
	investigationId: string;
	contextId: string;
}) => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.select([
			'investigations.id',
			'investigations.project_id as projectId',
			'investigations.error_group_id as errorGroupId',
			'investigations.conversation_id as conversationId',
			'investigations.status',
			'investigations.confidence',
			'investigations.summary',
			'investigations.remediation_type as remediationType',
			'investigations.fix_pr_number as fixPrNumber',
			'error_groups.headline as errorGroupHeadline',
			'error_groups.resolution_state as errorGroupResolutionState',
		])
		.where('investigations.id', '=', input.investigationId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'investigations.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();

	if (!row) return { investigation: null };

	const [result, github] = await Promise.all([
		loadInvestigationResult(row.conversationId),
		ProjectIntegrations.getGithubByProjectId(row.projectId, input.contextId),
	]);

	const repoFullName = github?.kind === 'github' ? githubRepoFullName(github.config) : null;

	return {
		investigation: {
			id: row.id,
			projectId: row.projectId,
			errorGroupId: row.errorGroupId,
			errorGroupHeadline: row.errorGroupHeadline,
			errorGroupResolutionState: row.errorGroupResolutionState,
			status: row.status,
			confidence: row.confidence,
			summary: row.summary,
			remediationType: row.remediationType,
			hasConversation: row.conversationId !== null,
			result,
			fixPrUrl: buildGithubPrUrl(repoFullName, row.fixPrNumber),
			errorGroupUrl: buildErrorGroupUrl(row.projectId, row.errorGroupId),
			url: buildInvestigationUrl(row.id),
		},
	};
};
