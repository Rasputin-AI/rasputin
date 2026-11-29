export const QUEUES = {
	Detection: 'detection',
	Investigation: 'investigation',
	Resolution: 'resolution',
	ExecutionRecording: 'execution-recording',
	SandboxCleanup: 'sandbox-cleanup',
} as const;

export const QUEUE_JOBS = {
	TriageErrorGroup: 'triage-error-group',
	AlertValidGroup: 'alert-valid-group',
	AlertRegression: 'alert-regression',
	RunInvestigation: 'run-investigation',
	AlertInvestigationResult: 'alert-investigation-result',
	RecoverStaleInvestigation: 'recover-stale-investigation',
	AlertDeployDetected: 'alert-deploy-detected',
	CheckDeployContainment: 'check-deploy-containment',
	RetryReleaseSourceMapping: 'retry-release-source-mapping',
	ExpireExecutionRecordingSession: 'expire-execution-recording-session',
	CleanupSandbox: 'cleanup-sandbox',
} as const;
