import { formatRelativeCompactTime } from '~utils/date';

export const statusPillClass =
	'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium';

export const formatOccurrenceCount = (count: number): string =>
	`${count.toLocaleString()} ${count === 1 ? 'occurrence' : 'occurrences'}`;

export const formatCompactAgo = (value: Date | string): string => {
	const compact = formatRelativeCompactTime(value);
	if (compact === 'now') return 'just now';
	if (/^\d+[mhd]$/.test(compact)) return `${compact} ago`;
	return compact;
};
