import { api } from '~api';
import type { SlackStatus } from './slack-types';

export const fetchSlackStatus = async (): Promise<{
	success: boolean;
	status: SlackStatus | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.slack.status.get();

	if (error) {
		return {
			success: false,
			status: null,
			errorMessage: error.value.message ?? 'Failed to fetch Slack status',
		};
	}

	return {
		success: true,
		status: data.payload,
	};
};
