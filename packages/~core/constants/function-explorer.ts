export const FUNCTION_LIST_PAGE_SIZE = 50;
export const FUNCTION_LIST_RANGES = ['1h', '24h', '7d', '30d', '90d', 'custom'] as const;
export const FUNCTION_LIST_SORTS = ['calls', 'average', 'failure'] as const;
export const FUNCTION_LIST_ACTIVITIES = ['all', 'observed', 'unobserved'] as const;

export const FUNCTION_TIME_WINDOWS = {
	'1h': { minutes: 60, bucketMinutes: 1 },
	'24h': { minutes: 24 * 60, bucketMinutes: 10 },
	'7d': { minutes: 7 * 24 * 60, bucketMinutes: 60 },
	'30d': { minutes: 30 * 24 * 60, bucketMinutes: 1440 },
	'90d': { minutes: 90 * 24 * 60, bucketMinutes: 1440 },
	custom: { minutes: 0, bucketMinutes: 1440 },
} as const;
