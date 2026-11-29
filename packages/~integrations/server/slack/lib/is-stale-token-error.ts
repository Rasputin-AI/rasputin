const STALE_TOKEN_ERRORS = new Set(['invalid_auth', 'account_inactive']);

export const slackPlatformError = (error: unknown): string | null => {
	if (typeof error !== 'object' || error === null) return null;
	if (!('data' in error)) return null;
	const data = error.data;
	if (typeof data !== 'object' || data === null) return null;
	if (!('error' in data) || typeof data.error !== 'string') return null;
	return data.error;
};

export const isStaleTokenError = (error: unknown): boolean => {
	const code = slackPlatformError(error);
	return code !== null && STALE_TOKEN_ERRORS.has(code);
};
