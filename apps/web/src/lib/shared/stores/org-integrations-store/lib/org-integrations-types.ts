import type { OrgIntegrationsSummary } from '~core/data-types';
import type { DiscordStatus } from '../../../discord/lib/discord-types';
import type { GithubStatus } from '../../../github/lib/github-types';
import type { SlackStatus } from '../../../slack/lib/slack-types';

export type OrgIntegrationsDetails = {
	github: GithubStatus | null;
	discord: DiscordStatus | null;
	slack: SlackStatus | null;
};

export type OrgIntegrationsState = {
	summary: {
		loading: boolean;
		data: OrgIntegrationsSummary | null;
		errorMessage: string | null;
	};
	details: {
		loading: boolean;
		data: OrgIntegrationsDetails | null;
		errorMessage: string | null;
	};
};
