export const onboardingAlertChannelCopy = (features: {
	discord: boolean;
	slack: boolean;
}): string | null => {
	if (features.discord && features.slack) {
		return 'Connecting Slack or Discord for alerts is optional.';
	}
	if (features.discord) return 'Connecting Discord for alerts is optional.';
	if (features.slack) return 'Connecting Slack for alerts is optional.';
	return null;
};
