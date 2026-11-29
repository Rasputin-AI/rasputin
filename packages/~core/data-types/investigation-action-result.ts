export type InvestigationActionResultSchema = {
	message: string;
	warning?: string;
	prUrl?: string;
	prNumber?: number;
	prRevisionId?: string;
	stateChanged?: boolean;
};
