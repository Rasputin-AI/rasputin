import type { PendingResolutionType } from '~db/schemas';

export type SetErrorGroupPendingResolutionBodySchema = {
	type: PendingResolutionType;
	commitSha?: string;
};

export type ErrorGroupPendingResolutionSchema = {
	pending_resolution_type: PendingResolutionType;
	pending_resolution_commit_sha: string | null;
	pending_resolution_requested_at: Date;
};
