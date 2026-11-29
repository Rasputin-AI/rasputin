import type { FunctionListRange } from '~core/data-types';

export const FUNCTION_RANGE_OPTIONS: { value: FunctionListRange; label: string }[] = [
	{ value: '1h', label: 'Last hour' },
	{ value: '24h', label: 'Last 24 hours' },
	{ value: '7d', label: 'Last 7 days' },
	{ value: '30d', label: 'Last 30 days' },
	{ value: '90d', label: 'Last 90 days' },
];

export const functionRangePeriodLabel = (range: FunctionListRange): string =>
	({
		'1h': 'last hour',
		'24h': 'last 24 hours',
		'7d': 'last 7 days',
		'30d': 'last 30 days',
		'90d': 'last 90 days',
		custom: 'selected period',
	})[range];
