export const buildFixAttemptBranchName = (investigationId: string, baseSha: string): string => {
	return `rasputin/fix-${investigationId.slice(0, 8)}-${baseSha.slice(0, 8)}`;
};
