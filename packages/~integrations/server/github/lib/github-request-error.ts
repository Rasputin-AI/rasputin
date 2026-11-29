export const githubStatus = (error: unknown): number | null => {
	if (!error || typeof error !== 'object') return null;
	if (!('status' in error)) return null;
	const status = error.status;
	return typeof status === 'number' ? status : null;
};

export const githubErrorMessage = (error: unknown): string => {
	if (error && typeof error === 'object' && 'response' in error) {
		const response = error.response;

		if (response && typeof response === 'object' && 'data' in response) {
			const data = response.data;
			if (
				data &&
				typeof data === 'object' &&
				'message' in data &&
				typeof data.message === 'string' &&
				data.message.trim()
			) {
				return data.message;
			}
		}
	}
	return error instanceof Error ? error.message : String(error);
};
