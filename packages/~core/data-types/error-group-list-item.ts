import type { ErrorGroupClassification, PendingResolutionType, ResolutionState } from '~db/schemas';
import type { ResolvedVia } from '~db/schemas/schema-primitives';

export type ErrorGroupListItemSchema = {
	id: string;
	project_id: string;
	project_name: string;
	headline: string | null;
	message: string;
	classification: ErrorGroupClassification | null;
	resolution_state: ResolutionState;
	resolved_via: ResolvedVia | null;
	pending_resolution_type: PendingResolutionType | null;
	occurrence_count: number | null;
	last_seen_at: Date | null;
	created_at: Date;
};
