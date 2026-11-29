import { formatAuthError } from './format-auth-error';

export const consumeAuthErrorParam = (url: URL): string | null => {
	const error = url.searchParams.get('error');
	if (!error) return null;

	url.searchParams.delete('error');
	url.searchParams.delete('error_description');

	return formatAuthError(error);
};
