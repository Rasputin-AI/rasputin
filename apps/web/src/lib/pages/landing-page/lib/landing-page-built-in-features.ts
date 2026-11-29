export const LANDING_PAGE_BUILT_IN_FEATURES = [
	{
		id: 'grouping',
		title: 'Semantic error grouping',
		description:
			'Related failures roll up into one issue, even when the messages do not match exactly.',
	},
	{
		id: 'noise',
		title: 'Less alert noise',
		description:
			'We filter out irrelevant errors so your team can focus on issues that need attention.',
	},
	{
		id: 'integrations',
		title: 'Context from your existing tools',
		description:
			'Bring logs, database records, and other context from connected tools into an investigation.',
	},
	{
		id: 'recording',
		title: 'Control what gets recorded',
		description:
			'Redact sensitive values and choose which parts of your application Rasputin records.',
	},
] as const;
