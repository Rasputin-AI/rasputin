import { writable } from 'svelte/store';
import { fetchDiscordStatus } from '../../discord/lib/fetch-discord-status';
import { fetchGithubStatus } from '../../github/lib/fetch-github-status';
import { fetchSlackStatus } from '../../slack/lib/fetch-slack-status';
import { fetchOrgIntegrationsSummary } from './lib/fetch-org-integrations-summary';
import type { OrgIntegrationsDetails, OrgIntegrationsState } from './lib/org-integrations-types';

const initialState: OrgIntegrationsState = {
	summary: {
		loading: true,
		data: null,
		errorMessage: null,
	},
	details: {
		loading: false,
		data: null,
		errorMessage: null,
	},
};

const createOrgIntegrationsStore = () => {
	const { subscribe, update, set } = writable<OrgIntegrationsState>(initialState);

	const loadSummary = async () => {
		update((state) => ({
			...state,
			summary: { ...state.summary, loading: true, errorMessage: null },
		}));

		const result = await fetchOrgIntegrationsSummary();

		if (result.success && result.summary) {
			update((state) => ({
				...state,
				summary: {
					loading: false,
					data: result.summary,
					errorMessage: null,
				},
			}));
			return;
		}

		update((state) => ({
			...state,
			summary: {
				loading: false,
				data: null,
				errorMessage: result.errorMessage ?? 'Failed to load integrations summary',
			},
		}));
	};

	const loadDetails = async () => {
		update((state) => ({
			...state,
			details: { loading: true, data: state.details.data, errorMessage: null },
		}));

		const [githubResult, discordResult, slackResult] = await Promise.all([
			fetchGithubStatus(),
			fetchDiscordStatus(),
			fetchSlackStatus(),
		]);

		const details: OrgIntegrationsDetails = {
			github: githubResult.success ? githubResult.status : null,
			discord: discordResult.success ? discordResult.status : null,
			slack: slackResult.success ? slackResult.status : null,
		};

		const errorMessage =
			!githubResult.success && !discordResult.success && !slackResult.success
				? (githubResult.errorMessage ??
					discordResult.errorMessage ??
					slackResult.errorMessage ??
					'Failed to load integrations')
				: null;

		update((state) => ({
			...state,
			details: {
				loading: false,
				data: details,
				errorMessage,
			},
		}));
	};

	const resetDetails = () => {
		update((state) => ({
			...state,
			details: initialState.details,
		}));
	};

	const reset = () => set(initialState);

	return { subscribe, loadSummary, loadDetails, resetDetails, reset };
};

export const orgIntegrations = createOrgIntegrationsStore();
