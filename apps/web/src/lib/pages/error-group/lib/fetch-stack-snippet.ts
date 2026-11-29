import { api } from '~api';
import type { ErrorGroupStackSnippet } from '~core/data-types';

type FetchStackSnippetResponse = {
	snippet: ErrorGroupStackSnippet | null;
	reason: string | null;
	success: boolean;
};

export const fetchStackSnippet = async (input: {
	errorGroupId: string;
	occurrenceId: string;
	frameIndex: number;
}): Promise<FetchStackSnippetResponse> => {
	const { data, error } = await api
		.errorGroups({
			errorGroupId: input.errorGroupId,
		})
		.stackSnippet.get({
			query: {
				occurrenceId: input.occurrenceId,
				frameIndex: String(input.frameIndex),
			},
		});

	if (error) {
		return {
			snippet: null,
			reason: 'request_failed',
			success: false,
		};
	}

	return {
		snippet: data.payload.snippet,
		reason: data.payload.reason,
		success: true,
	};
};
