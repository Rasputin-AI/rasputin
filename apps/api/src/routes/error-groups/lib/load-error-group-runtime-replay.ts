import type { ErrorGroupRuntimeReplaySchema } from '~core/data-types';
import { ErrorGroups } from '~db/services';

type LoadErrorGroupRuntimeReplayInput = {
	errorGroupId: string;
	organizationId: string;
	occurrenceId: string;
};

const empty = (reason: string): ErrorGroupRuntimeReplaySchema => ({
	runtime_state: null,
	reason,
});

export const loadErrorGroupRuntimeReplay = async (
	input: LoadErrorGroupRuntimeReplayInput,
): Promise<ErrorGroupRuntimeReplaySchema> => {
	const occurrence = await ErrorGroups.findOccurrenceForRuntimeReplay(
		input.occurrenceId,
		input.errorGroupId,
		input.organizationId,
	);

	if (!occurrence) {
		return empty('occurrence_not_found');
	}

	if (!occurrence.runtime_state) {
		return empty('runtime_state_missing');
	}

	return {
		runtime_state: occurrence.runtime_state,
		reason: null,
	};
};
