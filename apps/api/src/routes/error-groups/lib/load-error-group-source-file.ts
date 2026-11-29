import {
	emptyReplaySourceFile,
	loadProjectReplaySourceFile,
} from '@/lib/load-project-replay-source-file';
import type { ErrorGroupSourceFileSchema } from '~core/data-types';
import { ErrorGroups } from '~db/services';

type LoadErrorGroupSourceFileInput = {
	errorGroupId: string;
	organizationId: string;
	occurrenceId: string;
	path: string;
	packageName?: string;
	contextId: string;
};

export const loadErrorGroupSourceFile = async (
	input: LoadErrorGroupSourceFileInput,
): Promise<ErrorGroupSourceFileSchema> => {
	const occurrence = await ErrorGroups.findOccurrenceForSourceFile(
		input.occurrenceId,
		input.errorGroupId,
		input.organizationId,
	);

	if (!occurrence) {
		return emptyReplaySourceFile('occurrence_not_found');
	}

	return loadProjectReplaySourceFile({
		projectId: occurrence.project_id,
		organizationId: occurrence.organization_id,
		release: occurrence.release,
		path: input.path,
		packageName: input.packageName,
		contextId: input.contextId,
	});
};
