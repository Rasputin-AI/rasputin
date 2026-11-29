import type { ReplaySourceCacheEntry } from '$lib/runtime-replay/lib';
import { api } from '~api';

export const fetchSourceFile = async (input: {
	errorGroupId: string;
	occurrenceId: string;
	path: string;
	packageName?: string;
}): Promise<ReplaySourceCacheEntry> => {
	const { data, error } = await api
		.errorGroups({ errorGroupId: input.errorGroupId })
		.sourceFile.get({
			query: {
				occurrenceId: input.occurrenceId,
				path: input.path,
				...(input.packageName ? { packageName: input.packageName } : {}),
			},
		});

	if (error) {
		return {
			lines: null,
			reason: 'request_failed',
			release: null,
			candidates: [],
		};
	}

	return {
		lines: data.payload.file?.lines ?? null,
		reason: data.payload.reason,
		release: data.payload.release,
		candidates: data.payload.candidates,
	};
};
