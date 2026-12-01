import type { ExecutionTypeDetail } from '~core/data-types';
import { formatRelativeCompactTime } from '~utils/date';
import { capitalize, normalize } from '~utils/string';
import { formatExecutionKindLabel } from './format-execution-type-title';

type ExecutionTypeMetadataField = {
	key: 'kind' | 'environment' | 'first_seen' | 'last_seen';
	label: string;
	value: string;
};

const isRelativeCompact = (compact: string): boolean => {
	return compact === 'now' || /^\d+[mhd]$/.test(compact);
};

export const formatExecutionTypeLastSeen = (value: Date | string | null): string => {
	if (value == null) return 'Not observed yet';
	return formatRelativeCompactTime(value);
};

export const formatExecutionTypeSeenAgo = (value: Date | string | null): string => {
	if (value == null) return 'Not seen yet';
	const compact = formatRelativeCompactTime(value);
	if (compact === 'now') return 'just now';
	if (isRelativeCompact(compact)) return `${compact} ago`;
	return compact;
};

export const formatExecutionTypeMetadata = (
	detail: ExecutionTypeDetail,
): ExecutionTypeMetadataField[] => [
	{
		key: 'kind',
		label: 'Kind',
		value: formatExecutionKindLabel(detail.kind),
	},
	{
		key: 'environment',
		label: 'Environment',
		value: capitalize(normalize(detail.environment)),
	},
	{
		key: 'first_seen',
		label: 'First seen',
		value: formatExecutionTypeSeenAgo(detail.first_seen_at),
	},
	{
		key: 'last_seen',
		label: 'Last seen',
		value: formatExecutionTypeSeenAgo(detail.last_seen_at),
	},
];
