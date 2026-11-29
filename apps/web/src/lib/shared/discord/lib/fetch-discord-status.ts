import { api } from '~api';
import type { DiscordStatus } from './discord-types';

export const fetchDiscordStatus = async (): Promise<{
	success: boolean;
	status: DiscordStatus | null;
	errorMessage?: string;
}> => {
	const { data, error } = await api.discord.status.get();

	if (error) {
		return {
			success: false,
			status: null,
			errorMessage: error.value.message ?? 'Failed to fetch Discord status',
		};
	}

	return {
		success: true,
		status: data.payload,
	};
};
