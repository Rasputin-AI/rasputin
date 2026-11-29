export type ErrorGroupJobData = {
	errorGroupId: string;
};

export type InvestigationJobData = {
	investigationId: string;
};

export type RecoverStaleInvestigationJobData = {
	investigationId: string;
	claimGeneration: number;
};

export type DeployJobData = {
	deployId: string;
};

export type RetryReleaseSourceMappingJobData = {
	kind: 'instrumentation_manifest';
	organizationId: string;
	projectId: string;
	release: string;
	attempt: number;
};

export type ResolutionJobData = DeployJobData | RetryReleaseSourceMappingJobData;

export type ExpireExecutionRecordingSessionJobData = {
	sessionId: string;
};

export type SandboxCleanupJobData = {
	machineId: string;
	organizationId: string;
};

export type InvestigationResultJobData = {
	conversationId: string;
};
