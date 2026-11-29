import { ErrorGroups, type ManualResolveErrorGroupResult } from '~db/services/error-groups-service';
import { OpenCodeClient } from '~integrations/server';
import { formatManualResolveMessage } from './format-manual-resolve-message';

type RunManualResolveErrorGroupResult = {
	result: ManualResolveErrorGroupResult;
	message: string;
};

export const runManualResolveErrorGroup = async (
	errorGroupId: string,
	contextId: string,
): Promise<RunManualResolveErrorGroupResult> => {
	const result = await ErrorGroups.manualResolve(errorGroupId, contextId);

	if (result.status === 'resolved' || result.status === 'already_resolved') {
		await OpenCodeClient.cleanupResolvedWorkspaces(contextId, errorGroupId);
	}

	return {
		result,
		message: formatManualResolveMessage(result),
	};
};
