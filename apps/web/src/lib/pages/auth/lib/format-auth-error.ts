export const formatAuthError = (code: string): string => {
	return code.replaceAll('_', ' ');
};
