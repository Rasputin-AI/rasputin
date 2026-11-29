import type { ErrorGroupClassification, ErrorGroupSeverity } from '~db/schemas';

export type TriageModelInput = {
	group_id: string;
	message: string;
	culprit: string | null;
	top_frames: string[];
	request_route: string | null;
};

export type TriageClassification = {
	group_id: string;
	classification: ErrorGroupClassification;
	severity: ErrorGroupSeverity;
};

export type TriageVerdict = TriageClassification & {
	headline: string;
};
