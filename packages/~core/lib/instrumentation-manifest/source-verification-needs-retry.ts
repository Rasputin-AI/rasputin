export const sourceVerificationNeedsRetry = (status: string | null | undefined): boolean =>
	status === 'unavailable' || status === 'commit_not_found';
