import type {
	ErrorGroupDetailSchema,
	ErrorGroupHistoryEventInput,
	ErrorGroupHistoryItem,
} from '~core/data-types';
import {
	buildErrorGroupHistory,
	buildGithubPrUrl,
	pickBestErrorGroupStack,
	readEnvironmentStats,
} from '~core/lib';
import { logger } from '~core/logger';
import type { GithubIntegrationConfig } from '~db/schemas';
import type { Environment, ResolvedVia } from '~db/schemas/schema-primitives';
import { ErrorGroupEvents, ErrorGroups, Investigations, ProjectIntegrations } from '~db/services';

const toHistoryEvent = (
	event: Awaited<ReturnType<typeof ErrorGroupEvents.listByErrorGroupId>>[number],
): ErrorGroupHistoryEventInput => {
	if (event.type === 'fix_deployed') {
		return {
			type: 'fix_deployed',
			id: event.id,
			investigation_id: event.investigation_id,
			created_at: event.created_at,
			...event.payload,
		};
	}

	if (event.type === 'reopened') {
		return {
			type: 'reopened',
			id: event.id,
			investigation_id: event.investigation_id,
			created_at: event.created_at,
		};
	}

	if (event.type === 'resolved') {
		return {
			type: 'resolved',
			id: event.id,
			investigation_id: event.investigation_id,
			created_at: event.created_at,
			via: event.payload.via,
		};
	}

	return {
		type: event.type,
		id: event.id,
		investigation_id: event.investigation_id,
		created_at: event.created_at,
	};
};

const toHistoryItem = (
	item: ReturnType<typeof buildErrorGroupHistory>['items'][number],
	repoFullName: string | null,
	closedViaByInvestigation: Map<string, ResolvedVia>,
): ErrorGroupHistoryItem => {
	if (item.kind !== 'episode') return item;

	const { fix_pr_number, ...episode } = item;
	return {
		...episode,
		fix_pr_number,
		fix_pr_url: buildGithubPrUrl(repoFullName, fix_pr_number),
		closed_via: closedViaByInvestigation.get(episode.investigation_id) ?? null,
	};
};

export const buildErrorGroupDetail = async (
	errorGroupId: string,
	organizationId: string,
	environment: Environment,
	contextId: string,
): Promise<ErrorGroupDetailSchema | null> => {
	const group = await ErrorGroups.findForOrganization(errorGroupId, organizationId);
	if (!group) return null;

	const [occurrences, investigations, events, githubIntegration] = await Promise.all([
		ErrorGroups.listOccurrenceFacts(errorGroupId, environment),
		Investigations.listByErrorGroupId(errorGroupId),
		ErrorGroupEvents.listByErrorGroupId(errorGroupId, contextId),
		ProjectIntegrations.getGithubByProjectId(group.project_id, contextId),
	]);

	const repoFullName =
		githubIntegration?.kind === 'github'
			? ((githubIntegration.config as GithubIntegrationConfig).repo_full_name ?? null)
			: null;

	const stack = pickBestErrorGroupStack(occurrences, {
		regressedAt: group.regressed_at,
	});

	const { items, recoveredOrphanIds } = buildErrorGroupHistory(
		investigations,
		events.map(toHistoryEvent),
	);

	if (recoveredOrphanIds.length > 0) {
		logger.warning('Error group history recovered unlinked investigations', contextId, {
			errorGroupId,
			recoveredOrphanIds,
		});
	}

	if (occurrences.length === 0) return null;

	const stats = readEnvironmentStats(group.environment_stats, environment);
	if (!stats) return null;

	const closedViaByInvestigation = new Map<string, ResolvedVia>();
	for (const event of events) {
		if (event.type !== 'resolved' || !event.investigation_id) continue;
		if (closedViaByInvestigation.has(event.investigation_id)) continue;
		closedViaByInvestigation.set(event.investigation_id, event.payload.via);
	}

	return {
		id: group.id,
		project_id: group.project_id,
		project_name: group.project_name,
		headline: group.headline,
		message: group.message,
		error_type: group.error_type,
		culprit: group.culprit,
		classification: group.classification,
		resolution_state: group.resolution_state,
		resolved_via: group.resolved_via,
		pending_resolution_type: group.pending_resolution_type,
		pending_resolution_commit_sha: group.pending_resolution_commit_sha,
		pending_resolution_requested_at: group.pending_resolution_requested_at,
		occurrence_count: stats.count,
		first_seen_at: stats.first_seen_at,
		last_seen_at: stats.last_seen_at,
		daily_counts: stats.daily_counts,
		stack,
		history: items.map((item) => toHistoryItem(item, repoFullName, closedViaByInvestigation)),
	};
};
