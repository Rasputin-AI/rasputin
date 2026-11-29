import type {
	InvestigationConfidence,
	InvestigationStatus,
	InvestigationTrigger,
	RemediationType,
} from '~db/schemas';
import type { ResolvedVia } from '~db/schemas/schema-primitives';

export type ErrorGroupHistoryEpisodeInput = {
	id: string;
	previous_investigation_id: string | null;
	created_at: Date;
	started_at: Date | null;
	completed_at: Date | null;
	trigger_reason: InvestigationTrigger;
	status: InvestigationStatus;
	confidence: InvestigationConfidence | null;
	summary: string | null;
	remediation_type: RemediationType | null;
	fix_pr_number: number | null;
};

export type ErrorGroupHistoryEventInput =
	| {
			type: 'fix_deployed';
			id: string;
			investigation_id: string | null;
			created_at: Date;
			via: ResolvedVia | null;
			deploy_id: string;
			still_occurring: boolean | null;
	  }
	| {
			type: 'reopened';
			id: string;
			investigation_id: string | null;
			created_at: Date;
	  }
	| {
			type: 'resolved';
			id: string;
			investigation_id: string | null;
			created_at: Date;
			via: ResolvedVia;
	  }
	| {
			type: 'triaged';
			id: string;
			investigation_id: string | null;
			created_at: Date;
	  };
