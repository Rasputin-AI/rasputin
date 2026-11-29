export const githubSlackDiscordHeading = (features: {
	slack: boolean;
	discord: boolean;
}): string => {
	if (features.slack && features.discord) return 'GitHub, Slack & Discord';
	if (features.slack) return 'GitHub & Slack';
	if (features.discord) return 'GitHub & Discord';
	return 'GitHub';
};
