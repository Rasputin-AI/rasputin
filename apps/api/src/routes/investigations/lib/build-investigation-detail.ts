import { TABLES } from '~core/constants';
import type { InvestigationDetailSchema } from '~core/data-types';
import { buildGithubPrUrl } from '~core/lib';
import { db } from '~db';
import type { GithubIntegrationConfig, InvestigationSchema } from '~db/schemas';
import { ProjectIntegrations } from '~db/services';
import { compareNewestFirst } from '~utils/date';

type InvestigationDetailInput = Pick<
	InvestigationSchema,
	| 'id'
	| 'project_id'
	| 'error_group_id'
	| 'status'
	| 'confidence'
	| 'remediation_type'
	| 'fix_pr_number'
	| 'fix_pr_revision_id'
> & {
	headline: InvestigationDetailSchema['error_group']['headline'];
	resolution_state: InvestigationDetailSchema['error_group']['resolution_state'];
};

const loadLatestInvestigationId = async (errorGroupId: string, fallbackId: string) => {
	const episodes = await db
		.selectFrom(TABLES.Investigation)
		.select(['id', 'previous_investigation_id', 'created_at'])
		.where('error_group_id', '=', errorGroupId)
		.execute();

	const namedAsPrevious = new Set(episodes.map((episode) => episode.previous_investigation_id));
	const byCreatedAt = compareNewestFirst('created_at');
	const tips = episodes.filter((episode) => !namedAsPrevious.has(episode.id)).sort(byCreatedAt);
	const newest = [...episodes].sort(byCreatedAt)[0];

	return tips[0]?.id ?? newest?.id ?? fallbackId;
};

export const buildInvestigationDetail = async (
	investigation: InvestigationDetailInput,
	contextId: string,
): Promise<InvestigationDetailSchema> => {
	const [githubIntegration, latestId] = await Promise.all([
		ProjectIntegrations.getGithubByProjectId(investigation.project_id, contextId),
		loadLatestInvestigationId(investigation.error_group_id, investigation.id),
	]);

	const githubRepoFullName =
		githubIntegration?.kind === 'github'
			? ((githubIntegration.config as GithubIntegrationConfig).repo_full_name ?? null)
			: null;

	return {
		id: investigation.id,
		project_id: investigation.project_id,
		github_repo_full_name: githubRepoFullName,
		status: investigation.status,
		confidence: investigation.confidence,
		error_group: {
			id: investigation.error_group_id,
			headline: investigation.headline,
			resolution_state: investigation.resolution_state,
		},
		fix_pr_number: investigation.fix_pr_number,
		fix_pr_revision_id: investigation.fix_pr_revision_id,
		fix_pr_url: buildGithubPrUrl(githubRepoFullName, investigation.fix_pr_number),
		is_tip: latestId === investigation.id,
		latest_investigation_id: latestId,
		remediation_type: investigation.remediation_type,
	};
};
