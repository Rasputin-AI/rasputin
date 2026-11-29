export type IntegrationSummary = {
	connected: boolean;
	count: number;
};

export type OrgIntegrationsSummary = {
	github: IntegrationSummary;
	discord: IntegrationSummary;
	slack: IntegrationSummary;
};
