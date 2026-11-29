import { ROUTES } from '~core/constants';
import type { ErrorGroupDetailSchema } from '~core/data-types';
import { formatRelativeCompactTime } from '~utils/date';

type ErrorGroupMetadataField = {
	key: 'project' | 'occurrences' | 'first_seen' | 'last_seen';
	label: string;
	value: string;
	href?: string;
};

export const statusPillClass =
	'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium';

const isRelativeCompact = (compact: string): boolean => {
	return compact === 'now' || /^\d+[mhd]$/.test(compact);
};

const formatOccurrenceCount = (count: number): string => {
	return count === 1 ? 'Once' : `${count} times`;
};

export const formatCompactAgo = (value: Date | string): string => {
	const compact = formatRelativeCompactTime(value);
	if (compact === 'now') return 'just now';
	if (isRelativeCompact(compact)) return `${compact} ago`;
	return compact;
};

export const formatErrorGroupMetadata = (
	group: ErrorGroupDetailSchema,
): ErrorGroupMetadataField[] => [
	{
		key: 'project',
		label: 'Project',
		value: group.project_name,
		href: ROUTES.web.dashboard.project(group.project_id),
	},
	{
		key: 'occurrences',
		label: 'How often its occurred',
		value: formatOccurrenceCount(group.occurrence_count),
	},
	{
		key: 'first_seen',
		label: 'First seen',
		value: formatCompactAgo(group.first_seen_at),
	},
	{
		key: 'last_seen',
		label: 'Last seen',
		value: formatCompactAgo(group.last_seen_at),
	},
];
