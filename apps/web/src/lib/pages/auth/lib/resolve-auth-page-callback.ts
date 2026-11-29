import { consumeAuthErrorParam } from './consume-auth-error-param';

type AuthPageMode = 'sign-in' | 'sign-up';

export const resolveAuthPageCallback = (
	url: URL,
): { error: string; cleanUrl: string; mode: AuthPageMode } | null => {
	const error = consumeAuthErrorParam(url);
	if (!error) return null;

	return {
		error,
		cleanUrl: `${url.pathname}${url.search}`,
		mode: 'sign-up',
	};
};
