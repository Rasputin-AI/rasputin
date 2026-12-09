import type {
	InvestigationConfidence,
	InvestigationStatus,
	RemediationType,
	ResolutionState,
} from '~db/schemas';

export type InvestigationDetailGroup = {
	id: string;
	headline: string | null;
	resolution_state: ResolutionState;
};

export type InvestigationDetailSchema = {
	id: string;
	project_id: string;
	github_repo_full_name: string | null;
	status: InvestigationStatus;
	confidence: InvestigationConfidence | null;
	error_group: InvestigationDetailGroup;
	fix_pr_number: number | null;
	fix_pr_revision_id: string | null;
	fix_pr_url: string | null;
	is_tip: boolean;
	latest_investigation_id: string;
	remediation_type: RemediationType | null;
};
