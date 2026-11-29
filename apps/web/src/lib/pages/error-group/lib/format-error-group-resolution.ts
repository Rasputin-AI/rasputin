import type { PendingResolutionType, ResolutionState } from '~db/schemas';
import type { ResolvedVia } from '~db/schemas/schema-primitives';

type ErrorGroupResolutionDisplay = {
	label: string;
	pillClass: string;
	tooltip: string | null;
	spinning?: boolean;
};

const resolutionPillClass: Record<ResolutionState, string> = {
	open: 'border-pill-error-border bg-pill-error-bg text-pill-error-fg',
	resolved: 'border-pill-success-border bg-pill-success-bg text-pill-success-fg',
	ignored: 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg',
};

const resolutionLabel: Record<ResolutionState, string> = {
	open: 'Needs a fix',
	resolved: 'Resolved',
	ignored: 'Ignored',
};

const pendingResolutionPillClass = 'border-pill-info-border bg-pill-info-bg text-pill-info-fg';

const formatResolvedViaTooltip = (resolvedVia: ResolvedVia | null): string => {
	switch (resolvedVia) {
		case 'manual':
			return 'You marked this as fixed';
		case 'stale':
			return 'No errors seen for a while';
		case 'silence':
			return 'Automatically resolved after 7 days without occurrences';
		case 'ancestry':
		case 'marker':
		case 'pr_ref':
			return 'Fix verified in production';
		default:
			return 'Error is no longer occurring';
	}
};

export const getGroupResolutionDisplay = (
	resolutionState: ResolutionState,
	resolvedVia: ResolvedVia | null,
	pendingResolutionType: PendingResolutionType | null = null,
): ErrorGroupResolutionDisplay => {
	if (resolutionState === 'resolved') {
		return {
			label: resolutionLabel.resolved,
			pillClass: resolutionPillClass.resolved,
			tooltip: formatResolvedViaTooltip(resolvedVia),
		};
	}

	if (resolutionState === 'ignored') {
		return {
			label: resolutionLabel.ignored,
			pillClass: resolutionPillClass.ignored,
			tooltip: null,
		};
	}

	if (pendingResolutionType !== null) {
		return {
			label: 'Pending resolution',
			pillClass: pendingResolutionPillClass,
			tooltip: null,
		};
	}

	return {
		label: resolutionLabel.open,
		pillClass: resolutionPillClass.open,
		tooltip: null,
	};
};
