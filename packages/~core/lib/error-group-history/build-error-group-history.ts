import { compareNewestFirst } from '~utils/date';
import type {
	ErrorGroupHistoryEpisodeInput,
	ErrorGroupHistoryEventInput,
	ErrorGroupHistoryItem,
} from '../../data-types';

type BuildErrorGroupHistoryResult = {
	items: ErrorGroupHistoryBuiltItem[];
	recoveredOrphanIds: string[];
};

type ErrorGroupHistoryBuiltItem =
	| (Omit<Extract<ErrorGroupHistoryItem, { kind: 'episode' }>, 'fix_pr_url'> & {
			fix_pr_number: number | null;
	  })
	| Extract<ErrorGroupHistoryItem, { kind: 'reopened' | 'resolved' | 'fix_deployed' }>;

const HISTORY_KIND_ORDER = {
	reopened: 0,
	resolved: 1,
	episode: 2,
	fix_deployed: 3,
} as const;

const toEpisodeItem = (
	episode: ErrorGroupHistoryEpisodeInput,
): Extract<ErrorGroupHistoryBuiltItem, { kind: 'episode' }> => ({
	kind: 'episode',
	created_at: episode.created_at,
	started_at: episode.started_at,
	completed_at: episode.completed_at,
	investigation_id: episode.id,
	trigger_reason: episode.trigger_reason,
	status: episode.status,
	confidence: episode.confidence,
	summary: episode.summary,
	remediation_type: episode.remediation_type,
	fix_pr_number: episode.fix_pr_number,
	closed_via: null,
});

const compareHistoryItems = (a: ErrorGroupHistoryBuiltItem, b: ErrorGroupHistoryBuiltItem) => {
	const delta = b.created_at.getTime() - a.created_at.getTime();
	if (delta !== 0) return delta;
	return HISTORY_KIND_ORDER[a.kind] - HISTORY_KIND_ORDER[b.kind];
};

export const buildErrorGroupHistory = (
	episodes: ErrorGroupHistoryEpisodeInput[],
	events: ErrorGroupHistoryEventInput[],
): BuildErrorGroupHistoryResult => {
	const byId = new Map(episodes.map((episode) => [episode.id, episode]));
	const namedAsPrevious = new Set(
		episodes
			.map((episode) => episode.previous_investigation_id)
			.filter((id): id is string => id !== null),
	);

	const byCreatedAt = compareNewestFirst('created_at');
	const tips = episodes.filter((episode) => !namedAsPrevious.has(episode.id)).sort(byCreatedAt);

	const visited = new Set<string>();
	let current: ErrorGroupHistoryEpisodeInput | undefined = tips[0];

	while (current && !visited.has(current.id)) {
		visited.add(current.id);
		const previousId: string | null = current.previous_investigation_id;
		current = previousId ? byId.get(previousId) : undefined;
	}

	const recoveredOrphanIds = episodes
		.filter((episode) => !visited.has(episode.id))
		.map((episode) => episode.id);

	const items: ErrorGroupHistoryBuiltItem[] = episodes.map(toEpisodeItem);

	for (const event of events) {
		if (event.type === 'fix_deployed') {
			items.push({
				kind: 'fix_deployed',
				created_at: event.created_at,
				investigation_id: event.investigation_id,
				deploy_id: event.deploy_id,
				via: event.via,
				still_occurring: event.still_occurring,
			});
			continue;
		}

		if (event.type === 'reopened') {
			items.push({ kind: 'reopened', created_at: event.created_at });
			continue;
		}

		if (event.type === 'resolved') {
			items.push({
				kind: 'resolved',
				created_at: event.created_at,
				via: event.via,
			});
		}
	}

	items.sort(compareHistoryItems);

	return { items, recoveredOrphanIds };
};
