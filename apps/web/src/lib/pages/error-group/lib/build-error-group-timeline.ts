import { ROUTES } from '~core/constants';
import type { ErrorGroupDetailSchema, ErrorGroupHistoryItem } from '~core/data-types';
import type { ResolvedVia } from '~db/schemas/schema-primitives';
import { coerceDate, formatUtcShortDate } from '~utils/date';
import { formatCompactAgo } from './format-error-group-header';

type HistoryEpisode = Extract<ErrorGroupHistoryItem, { kind: 'episode' }>;
type HistoryBeat = Extract<ErrorGroupHistoryItem, { kind: 'reopened' }>;
type HistoryResolved = Extract<ErrorGroupHistoryItem, { kind: 'resolved' }>;

type CollapsedEntry = TimelineBeatEntry | { type: 'episode'; key: string; episode: HistoryEpisode };

export type TimelineNodeVariant =
	| 'hollow'
	| 'terminus'
	| 'running'
	| 'resolved'
	| 'failed'
	| 'open'
	| 'info'
	| 'neutral';

export type TimelineNode = {
	variant: TimelineNodeVariant;
	pulse?: boolean;
};

export type TimelineBeatEntry = {
	type: 'beat';
	href?: string;
	key: string;
	label: string;
	when: string;
	node: TimelineNode;
};

export type TimelineEpisodeEntry = {
	type: 'episode';
	key: string;
	label: string;
	when: string;
	href: string;
	node: TimelineNode;
};

export type TimelineTerminusEntry = {
	type: 'terminus';
	key: 'first-seen';
	label: string;
	when: string;
	node: TimelineNode;
};

export type TimelineEntry = TimelineBeatEntry | TimelineEpisodeEntry | TimelineTerminusEntry;

const asDate = (value: Date | string): Date => coerceDate(value) ?? new Date(value);

const isInvestigatingStatus = (status: HistoryEpisode['status']): boolean => {
	return status === 'pending' || status === 'running';
};

const isStaleRunningEpisode = (episode: HistoryEpisode, liveEpisodeId: string | null): boolean => {
	return isInvestigatingStatus(episode.status) && episode.investigation_id !== liveEpisodeId;
};

const pastErrorGroupHistory = (
	group: ErrorGroupDetailSchema,
	liveEpisodeId: string | null = null,
): ErrorGroupHistoryItem[] => {
	const liveId = liveEpisodeId ?? null;
	return group.history.filter(
		(item) => item.kind !== 'episode' || item.investigation_id !== liveId,
	);
};

const formatBeatWhen = (earliest: Date | string, latest: Date | string, count: number): string => {
	if (count === 1) return formatCompactAgo(asDate(latest));

	const start = formatUtcShortDate(asDate(earliest));
	const end = formatUtcShortDate(asDate(latest));
	if (start === end) return start;
	return `${start}–${end}`;
};

const formatResolvedBeatLabel = (via: ResolvedVia): string => {
	if (via === 'manual') return 'Marked as resolved';
	if (via === 'stale') return 'Error stopped occurring on its own';
	if (via === 'silence') return 'Automatically resolved after 7 days without occurrences';
	return 'Fix verified in production';
};

const toResolvedBeat = (item: HistoryResolved): TimelineBeatEntry => ({
	type: 'beat',
	key: `resolved:${asDate(item.created_at).toISOString()}:${item.via}`,
	label: formatResolvedBeatLabel(item.via),
	when: formatCompactAgo(asDate(item.created_at)),
	node: { variant: 'resolved' },
});

const collapseBeats = (
	items: ErrorGroupHistoryItem[],
	investigationHref: (id: string) => string,
): CollapsedEntry[] => {
	const entries: CollapsedEntry[] = [];
	let beatRun: HistoryBeat[] = [];

	const flushBeatRun = () => {
		if (beatRun.length === 0) return;

		const earliest = beatRun[beatRun.length - 1].created_at;
		const latest = beatRun[0].created_at;

		entries.push({
			type: 'beat',
			key: `beat:reopened:${asDate(latest).toISOString()}:${beatRun.length}`,
			label: beatRun.length === 1 ? 'Error came back' : `Error came back ${beatRun.length} times`,
			when: formatBeatWhen(earliest, latest, beatRun.length),
			node: { variant: 'hollow' },
		});
		beatRun = [];
	};

	for (const item of items) {
		if (item.kind === 'episode') {
			flushBeatRun();
			entries.push({ type: 'episode', key: item.investigation_id, episode: item });
			continue;
		}

		if (item.kind === 'fix_deployed') {
			flushBeatRun();
			entries.push({
				type: 'beat',
				key: `fix-deployed:${item.investigation_id}:${item.deploy_id}`,
				href: item.investigation_id ? investigationHref(item.investigation_id) : undefined,
				label: item.still_occurring ? 'Fix deployed, error still occurring' : 'Fix deployed',
				when: formatCompactAgo(asDate(item.created_at)),
				node: { variant: 'info' },
			});
			continue;
		}

		if (item.kind === 'resolved') {
			flushBeatRun();
			entries.push(toResolvedBeat(item));
			continue;
		}

		beatRun.unshift(item);
	}

	flushBeatRun();
	return entries;
};

const getEpisodeNode = (episode: HistoryEpisode, liveEpisodeId: string | null): TimelineNode => {
	if (episode.investigation_id === liveEpisodeId && isInvestigatingStatus(episode.status)) {
		return { variant: 'running', pulse: true };
	}

	if (isStaleRunningEpisode(episode, liveEpisodeId)) {
		return { variant: 'failed' };
	}

	if (episode.status === 'failed') {
		return { variant: 'failed' };
	}

	if (episode.fix_pr_number !== null) {
		return { variant: 'info' };
	}

	if (episode.remediation_type && episode.remediation_type !== 'code_fix') {
		return { variant: 'neutral' };
	}

	if (episode.remediation_type === 'code_fix' && episode.fix_pr_number === null) {
		return { variant: 'open' };
	}

	return { variant: 'neutral' };
};

const formatEpisodeTimelineLabel = (
	episode: HistoryEpisode,
	liveEpisodeId: string | null,
): string => {
	if (isStaleRunningEpisode(episode, liveEpisodeId)) {
		return "Investigation didn't finish";
	}

	if (episode.status === 'failed') {
		return 'Investigation failed';
	}

	if (isInvestigatingStatus(episode.status)) {
		return 'Investigation in progress';
	}

	if (episode.remediation_type === 'code_fix') {
		return episode.fix_pr_number !== null
			? 'Investigated error, opened a pull request'
			: 'Investigated error, code change needed';
	}

	if (episode.remediation_type === 'operational') {
		return 'Investigated error, nothing to fix in code';
	}

	if (episode.remediation_type === 'transient') {
		return 'Investigated error, load spike self-resolved';
	}

	if (episode.remediation_type === 'external') {
		return 'Investigated error, upstream provider failure';
	}

	return 'Investigated error';
};

const enrichEpisodeEntry = (
	entry: { type: 'episode'; key: string; episode: HistoryEpisode },
	liveEpisodeId: string | null,
	href: string,
): TimelineEpisodeEntry => {
	const { episode } = entry;

	return {
		type: 'episode',
		key: entry.key,
		label: formatEpisodeTimelineLabel(episode, liveEpisodeId),
		when: formatUtcShortDate(asDate(episode.created_at)),
		href,
		node: getEpisodeNode(episode, liveEpisodeId),
	};
};

export const historyEmptyMessage = (
	group: ErrorGroupDetailSchema,
	liveEpisodeId: string | null = null,
): string | null => {
	if (pastErrorGroupHistory(group, liveEpisodeId).length > 0) return null;
	if (liveEpisodeId) return null;
	if (group.classification === null) return 'Not triaged yet';
	return 'Nothing investigated yet';
};

export const buildErrorGroupTimeline = (
	group: ErrorGroupDetailSchema,
	liveEpisodeId: string | null = null,
): TimelineEntry[] => {
	const investigationHref = (id: string) =>
		ROUTES.web.dashboard.projectErrorGroupInvestigation(group.project_id, group.id, id);

	const collapsed = collapseBeats(pastErrorGroupHistory(group, liveEpisodeId), investigationHref);

	const entries: TimelineEntry[] = collapsed.map((entry) => {
		if (entry.type === 'episode') {
			return enrichEpisodeEntry(
				entry,
				liveEpisodeId,
				investigationHref(entry.episode.investigation_id),
			);
		}

		return entry;
	});

	entries.push({
		type: 'terminus',
		key: 'first-seen',
		label: 'First seen',
		when: formatUtcShortDate(asDate(group.first_seen_at)),
		node: { variant: 'terminus' },
	});

	return entries;
};
