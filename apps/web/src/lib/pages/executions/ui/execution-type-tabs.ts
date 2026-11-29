export type ExecutionTypeTab = 'overview' | 'functions' | 'recordings';

export const executionTypeTabs = (
	retentionDays: number,
): { value: ExecutionTypeTab; label: string; tooltip?: string }[] => [
	{ value: 'overview', label: 'Overview' },
	{ value: 'functions', label: 'Functions' },
	{
		value: 'recordings',
		label: 'Recordings',
		tooltip: `Recordings get deleted after ${retentionDays} days`,
	},
];
