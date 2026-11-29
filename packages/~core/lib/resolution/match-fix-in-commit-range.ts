import type { DeployResolvedVia } from '~db/schemas/schema-primitives';
import { buildRasputinFixMarker } from '../../constants';

type CommitInRange = {
	sha: string;
	message: string;
};

type FixContainmentMatch = {
	via: DeployResolvedVia;
};

// The marker must survive into a deployed commit message; no merge webhook is required.
export const matchFixInCommitRange = (input: {
	investigationId: string;
	commits: CommitInRange[];
}): FixContainmentMatch | null => {
	const marker = buildRasputinFixMarker(input.investigationId);
	if (input.commits.some((commit) => commit.message.includes(marker))) {
		return { via: 'marker' };
	}

	return null;
};
