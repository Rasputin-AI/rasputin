import type { ErrorGroupDetailSchema, ErrorGroupHistoryItem } from '~core/data-types';
import { runtimePublicFeatures } from '~core/origin/runtime-origins';
import { coerceDate } from '~utils/date';
import { formatCompactAgo } from './format-error-group-header';

type HistoryEpisode = Extract<ErrorGroupHistoryItem, { kind: 'episode' }>;

type LiveInvestigationTone = 'investigating' | 'active' | 'failed';

const liveInvestigationAppearance: Record<
	LiveInvestigationTone,
	{ boxClass: string; iconClass: string }
> = {
	investigating: {
		boxClass: 'border-pill-info-border bg-pill-info-bg',
		iconClass: 'border-pill-info-border text-pill-info-fg',
	},
	active: {
		boxClass: 'border-pill-warning-border bg-pill-warning-bg',
		iconClass: 'border-pill-warning-border text-pill-warning-fg',
	},
	failed: {
		boxClass: 'border-brand-200 bg-brand-100/15',
		iconClass: 'border-brand-200 text-brand-default',
	},
};

const getLiveInvestigationTone = (episode: HistoryEpisode): LiveInvestigationTone => {
	if (isInvestigatingStatus(episode.status)) return 'investigating';
	if (episode.status === 'failed') return 'failed';
	return 'active';
};

const isInvestigatingStatus = (status: HistoryEpisode['status']): boolean => {
	return status === 'pending' || status === 'running';
};

export const isNoiseErrorGroup = (group: ErrorGroupDetailSchema): boolean => {
	return group.classification === 'noise';
};

export const latestErrorGroupEpisode = (group: ErrorGroupDetailSchema): HistoryEpisode | null => {
	return group.history.find((item): item is HistoryEpisode => item.kind === 'episode') ?? null;
};

const isCurrentCycleEpisode = (group: ErrorGroupDetailSchema, episode: HistoryEpisode): boolean => {
	if (group.resolution_state !== 'open') return false;
	if (episode.closed_via) return false;

	// Manual/silence resolve never sets closed_via, so a reopen is what ends that cycle.
	const reopened = group.history.find((item) => item.kind === 'reopened');
	if (!reopened) return true;

	const episodeAt = coerceDate(episode.created_at)?.getTime();
	const reopenedAt = coerceDate(reopened.created_at)?.getTime();
	return episodeAt == null || reopenedAt == null || episodeAt >= reopenedAt;
};

export const liveErrorGroupEpisode = (group: ErrorGroupDetailSchema): HistoryEpisode | null => {
	const latest = latestErrorGroupEpisode(group);
	if (!latest || !isCurrentCycleEpisode(group, latest)) return null;
	return latest;
};

export const canLaunchInvestigation = (group: ErrorGroupDetailSchema): boolean => {
	if (!runtimePublicFeatures.sandboxInvestigations) return false;
	if (isNoiseErrorGroup(group)) return false;
	if (group.classification !== 'valid') return false;
	if (group.resolution_state !== 'open') return false;

	const current = liveErrorGroupEpisode(group);
	if (!current) return true;
	if (isInvestigatingStatus(current.status)) return false;
	if (current.status === 'completed') return false;

	return current.status === 'failed';
};

export const canManuallyResolveErrorGroup = (group: ErrorGroupDetailSchema): boolean => {
	if (isNoiseErrorGroup(group)) return false;
	if (group.resolution_state !== 'open') return false;
	if (group.pending_resolution_type !== null) return false;

	const current = liveErrorGroupEpisode(group);
	if (current && isInvestigatingStatus(current.status)) return false;

	return true;
};

export const formatLiveInvestigation = (
	episode: HistoryEpisode,
	href: string,
): { title: string; started: string; href: string; boxClass: string; iconClass: string } => {
	const tone = getLiveInvestigationTone(episode);
	const isInvestigating = isInvestigatingStatus(episode.status);
	const timestamp = isInvestigating
		? (episode.started_at ?? episode.created_at)
		: (episode.completed_at ?? episode.started_at ?? episode.created_at);

	const title = isInvestigating
		? 'Investigating now'
		: episode.status === 'failed'
			? 'Investigation failed'
			: 'Investigation';

	return {
		title,
		started: `${isInvestigating ? 'Started' : 'Finished'} ${formatCompactAgo(timestamp)}`,
		href,
		...liveInvestigationAppearance[tone],
	};
};
