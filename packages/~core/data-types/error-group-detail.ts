import type {
	ErrorGroupClassification,
	FrameResolution,
	InvestigationConfidence,
	InvestigationStatus,
	InvestigationTrigger,
	PendingResolutionType,
	RemediationType,
	ResolutionState,
	StackFrame,
} from '~db/schemas';
import type { Environment, ResolvedVia } from '~db/schemas/schema-primitives';

type ErrorGroupHistoryEpisode = {
	kind: 'episode';
	created_at: Date;
	started_at: Date | null;
	completed_at: Date | null;
	investigation_id: string;
	trigger_reason: InvestigationTrigger;
	status: InvestigationStatus;
	confidence: InvestigationConfidence | null;
	summary: string | null;
	remediation_type: RemediationType | null;
	fix_pr_number: number | null;
	fix_pr_url: string | null;
	closed_via: ResolvedVia | null;
};

type ErrorGroupHistoryReopened = {
	kind: 'reopened';
	created_at: Date;
};

type ErrorGroupHistoryFixDeployed = {
	kind: 'fix_deployed';
	created_at: Date;
	investigation_id: string | null;
	deploy_id: string;
	via: ResolvedVia | null;
	still_occurring: boolean | null;
};

type ErrorGroupHistoryResolved = {
	kind: 'resolved';
	created_at: Date;
	via: ResolvedVia;
};

type ErrorGroupDetailStack = {
	occurrence_id: string;
	throw_frame_index: number;
	release: string;
	frames: StackFrame[];
	environment: Environment;
	resolution: FrameResolution | null;
	occurred_at: Date;
	is_latest: boolean;
	is_cycle_scoped: boolean;
	used_fallback: boolean;
};

export type ErrorGroupHistoryItem =
	| ErrorGroupHistoryFixDeployed
	| ErrorGroupHistoryEpisode
	| ErrorGroupHistoryReopened
	| ErrorGroupHistoryResolved;

export type ErrorGroupDetailSchema = {
	id: string;
	project_id: string;
	project_name: string;
	headline: string | null;
	message: string;
	error_type: string;
	culprit: string | null;
	classification: ErrorGroupClassification | null;
	resolution_state: ResolutionState;
	resolved_via: ResolvedVia | null;
	pending_resolution_type: PendingResolutionType | null;
	pending_resolution_commit_sha: string | null;
	pending_resolution_requested_at: Date | null;
	occurrence_count: number;
	first_seen_at: Date;
	last_seen_at: Date;
	daily_counts: Record<string, number>;
	stack: ErrorGroupDetailStack | null;
	history: ErrorGroupHistoryItem[];
};
