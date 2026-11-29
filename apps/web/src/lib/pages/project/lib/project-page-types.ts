import type { GithubStatus } from '$lib/shared/github/lib';
import type {
	GithubInstallationRepo,
	ProjectApiKeySummary,
	ProjectDsnSummary,
	ProjectSettings,
} from '~core/data-types';
import type {
	DiscordProjectIntegrationSchema,
	GithubProjectIntegrationSchema,
	ProjectSchema,
	SlackProjectIntegrationSchema,
} from '~db/schemas';

export type ApiResponseBase = {
	success: boolean;
	errorMessage?: string;
};

export type FetchProjectIntegrationsResponse = ApiResponseBase & {
	githubIntegration: GithubProjectIntegrationSchema | null;
	discordIntegration: DiscordProjectIntegrationSchema | null;
	slackIntegration: SlackProjectIntegrationSchema | null;
};

export type FetchProjectResponse = ApiResponseBase & {
	project: ProjectSchema | null;
};

export type FetchGithubStatusResponse = ApiResponseBase & {
	status: GithubStatus | null;
};

export type ConnectGithubResponse = ApiResponseBase & {
	url: string | null;
};

export type FetchGithubReposResponse = ApiResponseBase & {
	repos: GithubInstallationRepo[];
};

export type UpdateProjectGithubResponse = ApiResponseBase & {
	githubIntegration: GithubProjectIntegrationSchema | null;
};

export type UpdateProjectDiscordResponse = ApiResponseBase & {
	discordIntegration: DiscordProjectIntegrationSchema | null;
};

export type UpdateProjectSlackResponse = ApiResponseBase & {
	slackIntegration: SlackProjectIntegrationSchema | null;
};

export type CreateProjectApiKeyResponse = ApiResponseBase & {
	api_key: string | null;
	apiKey: ProjectApiKeySummary | null;
};

export type DeleteProjectApiKeyResponse = ApiResponseBase;

export type CreateProjectDsnResponse = ApiResponseBase & {
	dsn: ProjectDsnSummary | null;
};

export type DeleteProjectDsnResponse = ApiResponseBase;

export type FetchProjectSettingsResponse = ApiResponseBase & {
	dsns: ProjectDsnSummary[];
	apiKeys: ProjectApiKeySummary[];
};

export type UpdateProjectSettingsResponse = ApiResponseBase & {
	settings: ProjectSettings | null;
};
