export type UntriagedGroup = {
	id: string;
	organization_id: string;
	project_id: string;
	fingerprint: string;
	message: string;
	culprit: string | null;
	occurrence_count: number;
	first_seen_at: Date;
	first_deploy_id: string;
};

export type GroupOccurrenceSample = {
	top_frames: string[];
	request_route: string | null;
};

export type TriageWorkItem = UntriagedGroup & {
	sample: GroupOccurrenceSample | null;
};

export type AlertableGroup = {
	id: string;
	organization_id: string;
	project_id: string;
	first_deploy_id: string;
	first_seen_at: Date;
	occurrence_count: number;
	trigger_reason: 'new_fingerprint' | 'regression';
};
