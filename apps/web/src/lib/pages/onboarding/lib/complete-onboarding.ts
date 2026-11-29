import { api } from '~api';

type CompleteOnboardingInput = {
	name: string;
	githubInstallationId: string | null;
	githubRepoFullName: string | null;
	discordChannelId?: string;
	slackChannelId?: string;
};

export const completeOnboarding = async (input: CompleteOnboardingInput) => {
	if (!input.githubRepoFullName || !input.githubInstallationId) {
		return {
			success: false as const,
			errorMessage: 'Choose a GitHub repository.',
		};
	}

	const { data, error } = await api.projects.onboarding.post({
		name: input.name,
		github_installation_id: input.githubInstallationId,
		github_repo_full_name: input.githubRepoFullName,
		discord_channel_id: input.discordChannelId || undefined,
		slack_channel_id: input.slackChannelId || undefined,
	});

	if (error) {
		return {
			success: false as const,
			errorMessage: error.value.message ?? 'Failed to finish onboarding',
		};
	}

	return {
		success: true as const,
		project: data.payload.project,
		apiKey: data.payload.api_key,
		dsn: data.payload.dsn,
	};
};
